import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { generateAiConfiguration } from '../lib/config-generator.mjs'
import { detectProject } from '../lib/detector.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const cliEntry = path.join(__dirname, '..', 'index.mjs')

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

// 1. Existing Laravel project with custom AGENTS.md & DESIGN.md preserved
const laravelDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-cfg-laravel-'))
try {
  writeRel(laravelDir, 'artisan', '#!/usr/bin/env php\n')
  writeRel(laravelDir, 'composer.json', JSON.stringify({ require: { 'laravel/framework': '^11.0' } }))
  writeRel(laravelDir, 'AGENTS.md', '# Custom Team Rules\nAlways run php artisan test.\n')
  writeRel(laravelDir, 'DESIGN.md', '# Brand Design System\n')
  writeRel(laravelDir, '.agents/skills/team-internal/SKILL.md', '# Internal skill\n')

  const detected = detectProject(laravelDir)
  const res = generateAiConfiguration({
    rootDir: laravelDir,
    stackId: 'laravel',
    architectureId: 'modular-monolith',
    scale: 'enterprise',
    domain: 'multi-domain',
    overwriteDesign: false,
    agentIds: ['antigravity'],
    detected,
  })

  assert(fs.existsSync(path.join(laravelDir, '.slop', 'project.json')), 'Manifest .slop/project.json dibuat')
  assert(fs.existsSync(path.join(laravelDir, '.slop', 'rules', 'development.md')), 'development.md spesifik Laravel dibuat')
  assert(fs.existsSync(path.join(laravelDir, '.slop', 'rules', 'architecture.md')), 'architecture.md Modular Monolith dibuat')
  assert(fs.existsSync(path.join(laravelDir, '.slop', 'rules', 'testing.md')), 'testing.md Pest/PHPUnit dibuat')

  const devMd = fs.readFileSync(path.join(laravelDir, '.slop', 'rules', 'development.md'), 'utf8')
  assert(devMd.includes('$fillable') && devMd.includes('FormRequest'), 'development.md benar-benar spesifik Laravel (bukan template generik)')

  const agentsMd = fs.readFileSync(path.join(laravelDir, 'AGENTS.md'), 'utf8')
  assert(agentsMd.includes('Always run php artisan test.'), 'Aturan bawaan AGENTS.md tetap utuh')
  assert(agentsMd.includes('.slop/rules/development.md') && agentsMd.includes('Laravel'), 'Pointer AGENTS.md menyertakan konteks spesifik proyek')

  assert(fs.readFileSync(path.join(laravelDir, 'DESIGN.md'), 'utf8') === '# Brand Design System\n', 'DESIGN.md kustom tidak tertimpa')
  assert(fs.existsSync(path.join(laravelDir, '.agents', 'skills', 'team-internal', 'SKILL.md')), 'Skill kustom tim tidak terhapus')

  const mapJson = JSON.parse(fs.readFileSync(path.join(laravelDir, 'PROJECT_MAP.json'), 'utf8'))
  assert(mapJson.project_profile?.stack === 'laravel' && mapJson.project_profile?.architecture === 'modular-monolith', 'PROJECT_MAP.json diperkaya project_profile sambil menjaga kompatibilitas')
  assert(Array.isArray(mapJson.files) && mapJson.stats.total_files > 0, 'PROJECT_MAP.json tetap mempertahankan field files & stats')
  assert(res.stack.id === 'laravel', 'Return stack sesuai')
} finally {
  fs.rmSync(laravelDir, { recursive: true, force: true })
}

// 2. Non-interactive `init --yes --with-prd` on a Flutter project
const flutterDir = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-cfg-flutter-'))
try {
  writeRel(flutterDir, 'pubspec.yaml', 'name: pos_app\ndependencies:\n  flutter:\n    sdk: flutter\n')
  writeRel(flutterDir, 'lib/main.dart', 'void main() {}')

  const run = spawnSync(
    process.execPath,
    [cliEntry, 'init', '--yes', '--with-prd', '--scale=production', '--agents=claude'],
    { cwd: flutterDir, encoding: 'utf8' },
  )
  assert(run.status === 0, `CLI init --yes --with-prd sukses (status=${run.status})`)
  assert(fs.existsSync(path.join(flutterDir, 'docs', 'PRD.md')), 'PRD otomatis dibuat di docs/PRD.md')
  assert(fs.existsSync(path.join(flutterDir, 'CLAUDE.md')), 'CLAUDE.md dibuat untuk agen Claude Code')
  assert(fs.existsSync(path.join(flutterDir, 'DESIGN.md')), 'DESIGN.md preset Flutter dibuat')
  const designHead = fs.readFileSync(path.join(flutterDir, 'DESIGN.md'), 'utf8').slice(0, 200)
  assert(designHead.includes('Flutter') && designHead.includes('flutter_'), 'DESIGN.md baru memilih preset Flutter & memuat metadata proyek')
  const devMd = fs.readFileSync(path.join(flutterDir, '.slop', 'rules', 'development.md'), 'utf8')
  assert(devMd.includes('flutter_secure_storage'), 'development.md spesifik Flutter')
} finally {
  fs.rmSync(flutterDir, { recursive: true, force: true })
}

console.log(`\nHasil Pengujian Config Generator & Init: ${passed} lolos, ${failed} gagal.`)
if (failed > 0) process.exit(1)
