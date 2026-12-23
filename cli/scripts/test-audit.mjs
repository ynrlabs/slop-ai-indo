import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { runProjectAudit } from '../lib/audit/engine.mjs'

let passed = 0
let failed = 0

function assert(condition, message) {
  if (condition) {
    console.log(`ok   ${message}`)
    passed++
  } else {
    console.error(`FAIL ${message}`)
    failed++
  }
}

function writeRel(dir, rel, content) {
  const full = path.join(dir, rel)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content, 'utf8')
}

// 1. Neat-looking Laravel project with critical P0 security flaws -> must NOT get inflated score
const insecureLaravel = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-audit-p0-'))
try {
  writeRel(insecureLaravel, 'artisan', '#!/usr/bin/env php\n')
  writeRel(insecureLaravel, 'composer.json', JSON.stringify({ require: { 'laravel/framework': '^11.0' } }))
  writeRel(insecureLaravel, 'composer.lock', '{}')
  writeRel(insecureLaravel, '.gitignore', 'vendor/\n')
  writeRel(insecureLaravel, '.env', 'APP_KEY=base64:realproductionkey123456789\nDB_PASSWORD=SuperSecretProd99\n')
  writeRel(insecureLaravel, 'README.md', '# Demo\n\nLine 1\nLine 2\nLine 3\nLine 4\nLine 5\n')
  writeRel(insecureLaravel, 'app/Models/User.php', '<?php\nclass User {\n  protected $guarded = [];\n}\n')
  writeRel(insecureLaravel, 'app/Http/Controllers/UserController.php', '<?php\nclass UserController {\n  public function index() { return DB::select("SELECT * FROM users WHERE email = " . $request->email); }\n}\n')

  const { report, written } = runProjectAudit(insecureLaravel)
  assert(report.categories.length === 9, `Laporan audit mencakup 9 kategori (${report.categories.length})`)
  assert(report.summary.counts.P0 >= 2, `Mendeteksi minimal 2 temuan P0 Critical (${report.summary.counts.P0})`)
  assert(report.summary.overallScore <= 59, `Anti-inflation cap berlaku: overall score ${report.summary.overallScore} <= 59`)
  assert(report.summary.verdict === 'NOT APPROVED FOR PRODUCTION', `Verdict tegas NOT APPROVED FOR PRODUCTION (${report.summary.verdict})`)
  assert(fs.existsSync(written.markdownPath) && fs.existsSync(written.jsonPath), 'PROJECT_AUDIT_REPORT.md dan .slop/audit-latest.json tertulis')
} finally {
  fs.rmSync(insecureLaravel, { recursive: true, force: true })
}

// 2. Stateless React SPA (no database) -> Database must be N/A and weights renormalize to 100%
const cleanReact = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-audit-react-'))
try {
  writeRel(cleanReact, 'package.json', JSON.stringify({
    name: 'clean-spa',
    scripts: { test: 'vitest run' },
    dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
    devDependencies: { vitest: '^2.0.0' },
  }))
  writeRel(cleanReact, 'package-lock.json', '{}')
  writeRel(cleanReact, 'eslint.config.mjs', 'export default []')
  writeRel(cleanReact, '.gitignore', 'node_modules/\ndist/\n.env\n')
  writeRel(cleanReact, 'README.md', '# Clean SPA\n\nSetup:\n```bash\nnpm install\nnpm run test\n```\nDone.\n')
  writeRel(cleanReact, 'docs/PRD.md', '# PRD\n')
  writeRel(cleanReact, 'AGENTS.md', '# Rules\n')
  writeRel(cleanReact, 'PROJECT_MAP.json', '{}')
  writeRel(cleanReact, '.slop/rules/architecture.md', '# Arch\n')
  writeRel(cleanReact, 'src/features/home/Home.tsx', 'export function Home() { return <main><h1>Home</h1></main> }\n')
  writeRel(cleanReact, 'src/features/home/Home.test.tsx', 'test("renders and handles error state", () => { expect(1 + 1).toBe(2) })\n')

  const { report } = runProjectAudit(cleanReact, { writeArtifacts: false })
  const dbCat = report.categories.find((c) => c.id === 'database')
  assert(dbCat.applicable === false && dbCat.status === 'N/A', 'Proyek React stateless menandai kategori Database sebagai N/A')
  const weightSum = report.categories.reduce((acc, c) => acc + c.effectiveWeight, 0)
  assert(Math.abs(weightSum - 100) <= 0.5, `Bobot efektif ter-renormalisasi ke 100% (${weightSum.toFixed(1)}%)`)
  assert(report.summary.counts.P0 === 0, 'Proyek bersih memiliki 0 P0 Critical')
  assert(report.summary.overallScore >= 75, `Proyek sehat mendapat skor objektif >= 75 (${report.summary.overallScore})`)
  assert(report.unverified.length > 0, 'Item yang tidak bisa dicek statis dicatat jujur sebagai NOT VERIFIED')
} finally {
  fs.rmSync(cleanReact, { recursive: true, force: true })
}

// 3. Flutter stack-specific audit checks (insecure SharedPreferences + undisposed controller)
const flutterBad = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-audit-flutter-'))
try {
  writeRel(flutterBad, 'pubspec.yaml', 'name: demo_flutter\ndependencies:\n  flutter:\n    sdk: flutter\n')
  writeRel(flutterBad, 'pubspec.lock', '# lock\n')
  writeRel(flutterBad, 'lib/features/auth/presentation/login_screen.dart', `
    class LoginScreen {
      final controller = TextEditingController();
      void save(prefs) {
        prefs.setString('auth_token', 'abc');
        http.get('http://api.example.com/login');
      }
    }
  `)
  const { report } = runProjectAudit(flutterBad, { writeArtifacts: false })
  assert(report.findings.some((f) => f.category === 'security' && f.file.includes('login_screen.dart')), 'Mendeteksi SharedPreferences token / HTTP cleartext di Flutter')
  assert(report.findings.some((f) => f.category === 'performance' && f.title.includes('dispose')), 'Mendeteksi TextEditingController tanpa dispose() di Flutter')
  assert(report.findings.some((f) => f.category === 'architecture' && f.title.includes('Presentation')), 'Mendeteksi pemanggilan HTTP langsung di Presentation layer Flutter')
  assert(report.findings.some((f) => f.category === 'testing' && f.priority === 'P1'), 'Mendeteksi ketiadaan automated test sebagai P1')
} finally {
  fs.rmSync(flutterBad, { recursive: true, force: true })
}

// 4. Testing anti-slop T-01 detection (trivial assertions)
const fakeTests = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-audit-testslop-'))
try {
  writeRel(fakeTests, 'package.json', JSON.stringify({ name: 'fake-tests', dependencies: { express: '^4.19.0' } }))
  writeRel(fakeTests, 'src/server.js', 'export const ok = true;\n')
  writeRel(fakeTests, 'tests/server.test.js', 'test("fake", () => { expect(true).toBe(true) })\n')
  const { report } = runProjectAudit(fakeTests, { writeArtifacts: false })
  assert(report.findings.some((f) => f.category === 'testing' && f.title.includes('T-01')), 'Mendeteksi asersi hampa T-01 pada test suite')
} finally {
  fs.rmSync(fakeTests, { recursive: true, force: true })
}

console.log(`\nHasil Pengujian Project Audit & Scoring Engine: ${passed} lolos, ${failed} gagal.`)
if (failed > 0) process.exit(1)
