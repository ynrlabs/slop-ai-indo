import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { detectProject } from '../lib/detector.mjs'
import { loadStacks, getStackById } from '../lib/knowledge.mjs'
import { readProjectManifest, writeProjectManifest } from '../lib/manifest.mjs'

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

function makeFixture(name, setup) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `slop-detect-${name}-`))
  setup(dir)
  return dir
}

function writeRel(dir, rel, content) {
  const full = path.join(dir, rel)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, content, 'utf8')
}

// 1. Registry completeness
const stacks = loadStacks()
assert(stacks.length === 8, `Knowledge registry memuat 8 stack (${stacks.length})`)
for (const id of ['laravel', 'flutter', 'nextjs', 'react', 'codeigniter', 'nodejs', 'php-native', 'custom']) {
  const s = getStackById(id)
  assert(s && s.id === id && s.recommendedArchitectures.length > 0, `Stack ${id} valid dan memiliki rekomendasi arsitektur`)
}

// 2. Empty/new project
const emptyDir = makeFixture('empty', (d) => {
  writeRel(d, 'README.md', '# New App\n')
})
try {
  const res = detectProject(emptyDir)
  assert(res.mode === 'new', 'Direktori kosong/README terdeteksi sebagai proyek new')
  assert(res.primaryStack.id === 'custom', 'Direktori baru default ke custom')
} finally {
  fs.rmSync(emptyDir, { recursive: true, force: true })
}

// 3. Laravel
const laravelDir = makeFixture('laravel', (d) => {
  writeRel(d, 'artisan', '#!/usr/bin/env php\n')
  writeRel(d, 'composer.json', JSON.stringify({ require: { 'laravel/framework': '^11.0' }, 'require-dev': { 'pestphp/pest': '^3.0' } }))
  writeRel(d, 'app/Http/Controllers/OrderController.php', '<?php class OrderController {}')
  writeRel(d, 'database/migrations/2026_01_01_create_orders.php', '<?php')
  writeRel(d, 'tests/Feature/OrderTest.php', '<?php')
})
try {
  const res = detectProject(laravelDir)
  assert(res.mode === 'existing' && res.primaryStack.id === 'laravel' && res.primaryStack.confidence >= 90, 'Deteksi Laravel akurat')
  assert(res.primaryStack.version === '^11.0', 'Ekstraksi versi Laravel (^11.0)')
  assert(res.database.detected && res.database.signals.includes('eloquent'), 'Deteksi database Eloquent')
  assert(res.testing.hasTests && res.testing.runners.includes('pest'), 'Deteksi test runner Pest')
  assert(res.existingArchitecture?.id === 'mvc', 'Deteksi struktur MVC existing')
} finally {
  fs.rmSync(laravelDir, { recursive: true, force: true })
}

// 4. Flutter
const flutterDir = makeFixture('flutter', (d) => {
  writeRel(d, 'pubspec.yaml', 'name: kasir_app\nenvironment:\n  sdk: ">=3.4.0 <4.0.0"\ndependencies:\n  flutter:\n    sdk: flutter\n  sqflite: ^2.3.0\ndev_dependencies:\n  flutter_test:\n    sdk: flutter\n')
  writeRel(d, 'lib/main.dart', 'void main() {}')
  writeRel(d, 'lib/features/auth/presentation/login_page.dart', 'class LoginPage {}')
  writeRel(d, 'test/features/auth/login_test.dart', 'void main() {}')
})
try {
  const res = detectProject(flutterDir)
  assert(res.primaryStack.id === 'flutter' && res.primaryStack.confidence >= 90, 'Deteksi Flutter akurat')
  assert(res.packageManager === 'pub', 'Deteksi package manager pub')
  assert(res.existingArchitecture?.id === 'feature-first', 'Deteksi Feature-First pada Flutter')
  assert(res.testing.runners.includes('flutter_test'), 'Deteksi flutter_test')
} finally {
  fs.rmSync(flutterDir, { recursive: true, force: true })
}

// 5. Next.js (must NOT misdetect as React)
const nextDir = makeFixture('nextjs', (d) => {
  writeRel(d, 'package.json', JSON.stringify({ dependencies: { next: '15.1.0', react: '19.0.0', prisma: '^6.0.0' } }))
  writeRel(d, 'next.config.mjs', 'export default {}')
  writeRel(d, 'src/app/page.tsx', 'export default function Page() { return null }')
})
try {
  const res = detectProject(nextDir)
  assert(res.primaryStack.id === 'nextjs', 'Deteksi Next.js tidak tertukar dengan React')
  assert(!res.candidates.some((c) => c.id === 'react'), 'React dikecualikan ketika Next.js hadir')
} finally {
  fs.rmSync(nextDir, { recursive: true, force: true })
}

// 6. React SPA
const reactDir = makeFixture('react', (d) => {
  writeRel(d, 'package.json', JSON.stringify({ dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' }, devDependencies: { vitest: '^2.0.0' } }))
  writeRel(d, 'vite.config.ts', 'export default {}')
  writeRel(d, 'src/main.tsx', 'console.log(1)')
})
try {
  const res = detectProject(reactDir)
  assert(res.primaryStack.id === 'react', 'Deteksi React SPA akurat')
  assert(res.testing.runners.includes('vitest'), 'Deteksi Vitest')
} finally {
  fs.rmSync(reactDir, { recursive: true, force: true })
}

// 7. CodeIgniter
const ciDir = makeFixture('ci', (d) => {
  writeRel(d, 'spark', '#!/usr/bin/env php\n')
  writeRel(d, 'composer.json', JSON.stringify({ require: { 'codeigniter4/framework': '^4.5' } }))
  writeRel(d, 'app/Config/App.php', '<?php')
  writeRel(d, 'app/Modules/Billing/Controllers/Invoice.php', '<?php')
})
try {
  const res = detectProject(ciDir)
  assert(res.primaryStack.id === 'codeigniter', 'Deteksi CodeIgniter 4 akurat')
  assert(res.existingArchitecture?.id === 'hmvc', 'Deteksi HMVC pada CodeIgniter Modules')
} finally {
  fs.rmSync(ciDir, { recursive: true, force: true })
}

// 8. Node.js Backend
const nodeDir = makeFixture('nodejs', (d) => {
  writeRel(d, 'package.json', JSON.stringify({ dependencies: { fastify: '^5.0.0', 'drizzle-orm': '^0.36.0' } }))
  writeRel(d, 'src/modules/orders/routes.ts', 'export {}')
})
try {
  const res = detectProject(nodeDir)
  assert(res.primaryStack.id === 'nodejs', 'Deteksi Node.js backend akurat')
  assert(res.existingArchitecture?.id === 'modular-monolith', 'Deteksi Modular Monolith pada Node.js')
} finally {
  fs.rmSync(nodeDir, { recursive: true, force: true })
}

// 9. PHP Native
const phpDir = makeFixture('php', (d) => {
  writeRel(d, 'public/index.php', '<?php echo "ok";')
  writeRel(d, 'src/Repositories/UserRepository.php', '<?php')
})
try {
  const res = detectProject(phpDir)
  assert(res.primaryStack.id === 'php-native', 'Deteksi PHP Native akurat')
} finally {
  fs.rmSync(phpDir, { recursive: true, force: true })
}

// 10. Manifest merge & persistence
const manifestDir = makeFixture('manifest', () => {})
try {
  writeProjectManifest(manifestDir, { project: { name: 'demo', scale: 'production' }, stack: { id: 'laravel' } })
  writeProjectManifest(manifestDir, { project: { appType: 'api' }, architecture: { id: 'mvc' } })
  const m = readProjectManifest(manifestDir)
  assert(m.project.name === 'demo' && m.project.scale === 'production' && m.project.appType === 'api', 'Manifest merge mempertahankan field lama')
  assert(m.stack.id === 'laravel' && m.architecture.id === 'mvc', 'Manifest menyimpan stack dan arsitektur')
} finally {
  fs.rmSync(manifestDir, { recursive: true, force: true })
}

console.log(`\nHasil Pengujian Detector & Manifest: ${passed} lolos, ${failed} gagal.`)
if (failed > 0) process.exit(1)
