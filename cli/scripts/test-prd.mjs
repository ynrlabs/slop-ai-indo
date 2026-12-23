import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { generatePrd, validatePrdContent, writePrdFile } from '../lib/prd-generator.mjs'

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

// 1. Generate PRD across all 3 scales and verify all 13 mandatory sections + 0 slop
for (const scale of ['mvp', 'production', 'enterprise']) {
  const { content } = generatePrd({
    projectName: `BillingApp-${scale}`,
    summary: 'Aplikasi pengelolaan tagihan pelanggan dan pembayaran.',
    scale,
    domain: 'workflow',
    stackId: 'laravel',
    roles: ['Admin', 'Finance', 'Customer'],
    features: ['Autentikasi', 'Pembuatan Invoice', 'Pembayaran Webhook'],
  })
  const report = validatePrdContent(content)
  assert(report.valid, `PRD skala ${scale} lulus validasi (13/13 seksi, 0 hard-gate slop)`)
  assert(report.presentSections.length === 13, `PRD skala ${scale} memuat 13 seksi wajib`)
  if (scale === 'enterprise') {
    assert(content.includes('audit_logs') && content.includes('Phase 4: Staging & Rollout'), 'PRD skala enterprise memuat audit trail & fase staging/rollout')
  }
}

// 2. Stack-specific tailoring (Laravel vs Flutter vs React)
const laravelPrd = generatePrd({ projectName: 'Shop', stackId: 'laravel', scale: 'production' }).content
assert(laravelPrd.includes('FormRequest') && laravelPrd.includes('$fillable'), 'PRD Laravel memuat standar keamanan spesifik Laravel')

const flutterPrd = generatePrd({ projectName: 'KasirMobile', stackId: 'flutter', scale: 'production' }).content
assert(flutterPrd.includes('flutter_secure_storage') && flutterPrd.includes('SafeArea'), 'PRD Flutter memuat standar spesifik Flutter')

const reactPrd = generatePrd({ projectName: 'AdminSPA', stackId: 'react', scale: 'mvp' }).content
assert(reactPrd.includes('Stateless') && reactPrd.includes('DOMPurify'), 'PRD React SPA menyesuaikan bagian database stateless & XSS')

// 3. Validator rejects incomplete PRD and hype/fake metrics slop
const brokenPrd = '# PRD\n## 1. Project Overview\nUnlock the true power of AI with 99.9% satisfaction.\n'
const brokenReport = validatePrdContent(brokenPrd)
assert(!brokenReport.valid, 'Validator menolak PRD tidak lengkap & mengandung hype/metrik fiktif')
assert(brokenReport.missingSections.length === 12, `Validator mendeteksi 12 seksi hilang (${brokenReport.missingSections.length})`)
assert(brokenReport.slopFindings.length >= 2, `Validator mendeteksi pelanggaran slop (${brokenReport.slopFindings.length})`)

// 4. Safe write: does not overwrite existing file unless overwrite=true
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'slop-prd-test-'))
try {
  const first = writePrdFile(tmp, '# Existing PRD\n', { output: 'docs/PRD.md', overwrite: false })
  assert(first.written === true, 'Penulisan PRD pertama berhasil')
  const second = writePrdFile(tmp, '# New PRD\n', { output: 'docs/PRD.md', overwrite: false })
  assert(second.written === false && fs.readFileSync(first.path, 'utf8') === '# Existing PRD\n', 'PRD existing terlindungi saat overwrite=false')
  const third = writePrdFile(tmp, '# Replaced PRD\n', { output: 'docs/PRD.md', overwrite: true })
  assert(third.written === true && fs.readFileSync(first.path, 'utf8') === '# Replaced PRD\n', 'PRD dapat ditimpa saat overwrite=true')
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}

console.log(`\nHasil Pengujian PRD Generator: ${passed} lolos, ${failed} gagal.`)
if (failed > 0) process.exit(1)
