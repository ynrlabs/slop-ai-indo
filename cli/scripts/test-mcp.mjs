import { computeContrast, validateDeliveryGate, handleToolCall, SERVER_VERSION } from '../bin/slop-mcp.mjs'
import { VERSION } from '../lib/install.mjs'

let passed = 0
let failed = 0

function assert(condition, message) {
  if (condition) {
    console.log(`✔ [LULUS] ${message}`)
    passed++
  } else {
    console.error(`✖ [GAGAL] ${message}`)
    failed++
  }
}

// 0. Version sync check
assert(SERVER_VERSION === VERSION, `SERVER_VERSION (${SERVER_VERSION}) cocok dengan package version (${VERSION})`)

// 1. Pengujian kalkulasi kontras warna
const c1 = computeContrast('#0f172a', '#ffffff')
assert(c1.ratio >= 10 && c1.normalText.pass === true, 'Warna kontras tinggi memenuhi standar WCAG AA')

const c2 = computeContrast('#777777', '#ffffff')
assert(c2.ratio < 4.5 && c2.normalText.pass === false, 'Warna kontras rendah ditolak untuk teks normal WCAG AA')

// 2. Pengujian pemanggilan tool check_contrast
const toolRes1 = handleToolCall('check_contrast', { foreground: '#000000', background: '#ffffff' })
const parsed1 = JSON.parse(toolRes1.content[0].text)
assert(parsed1.ratio === 21, 'Rasio kontras hitam di atas putih bernilai 21:1')

// 3. Pengujian pemanggilan tool lint_snippet
const toolRes2 = handleToolCall('lint_snippet', {
  code: '<button class="rounded-full transition-all">Unlock the power</button>',
  filename: 'test.html'
})
const parsed2 = JSON.parse(toolRes2.content[0].text)
assert(parsed2.passed === false && parsed2.totalFindings >= 2, 'Linter snippet berhasil mendeteksi slop pada tombol HTML')

// 4. Pengujian pemanggilan tool validate_delivery_gate
const validReport = `
## Delivery Gate Report
- Aturan yang diuji: R-01, R-09, R-12 dipatuhi
- Bukti Smoke Test: Semua tombol diklik dan merespon
- Pemeriksaan Kontras: Rasio kontras 14.2:1 (Lolos WCAG AA)
- Status Kelulusan: PASS
`
const dgRes = handleToolCall('validate_delivery_gate', { report: validReport })
const parsedDg = JSON.parse(dgRes.content[0].text)
assert(parsedDg.valid === true, 'Laporan verifikasi lengkap dinyatakan valid')

const invalidReport = 'Semua terlihat baik!'
const dgResInvalid = handleToolCall('validate_delivery_gate', { report: invalidReport })
const parsedDgInvalid = JSON.parse(dgResInvalid.content[0].text)
assert(parsedDgInvalid.valid === false && parsedDgInvalid.missing.length === 4, 'Laporan verifikasi tidak lengkap berhasil ditolak')

// 5. Pengujian pemanggilan tool get_rule
const ruleRes = handleToolCall('get_rule', { ruleId: 'R-09' })
const parsedRule = JSON.parse(ruleRes.content[0].text)
assert(parsedRule.length > 0 && parsedRule[0].id === 'R-09', 'Aturan R-09 berhasil diambil dengan akurat')

// 6. Pengujian tool detect_project
const detRes = handleToolCall('detect_project', { targetPath: '.' })
const parsedDet = JSON.parse(detRes.content[0].text)
assert(parsedDet.primaryStack && typeof parsedDet.projectName === 'string', 'Tool detect_project mengembalikan profil proyek valid')

// 7. Pengujian tool recommend_architecture
const archRes = handleToolCall('recommend_architecture', { stackId: 'laravel', scale: 'production', domain: 'workflow' })
const parsedArch = JSON.parse(archRes.content[0].text)
assert(parsedArch.primary && parsedArch.recommendations.length >= 2, 'Tool recommend_architecture mengembalikan rekomendasi arsitektur')

// 8. Pengujian tool run_project_audit
const auditRes = handleToolCall('run_project_audit', { targetPath: '.' })
const parsedAudit = JSON.parse(auditRes.content[0].text)
assert(parsedAudit.categories.length === 9 && typeof parsedAudit.summary.overallScore === 'number', 'Tool run_project_audit mengembalikan laporan 9 kategori dan skor objektif')

console.log(`\nHasil Pengujian Tool MCP: ${passed} lolos, ${failed} gagal.`)
if (failed > 0) process.exit(1)
