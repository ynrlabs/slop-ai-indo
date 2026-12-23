import { spawnSync } from 'node:child_process'
import { findLineMatches } from '../context.mjs'

export function analyzeTesting(ctx) {
  const checks = []
  const findings = []

  const testFiles = ctx.testCodeFiles
  const prodCount = ctx.productionCodeFiles.length

  // 1. Presence of automated tests
  if (testFiles.length === 0) {
    checks.push({ id: 'test-presence', title: 'Keberadaan automated test suite', status: 'FAIL' })
    findings.push({
      priority: 'P1',
      title: 'Tidak ditemukan berkas pengujian otomatis (unit/feature/widget test)',
      file: null,
      line: null,
      evidence: `0 berkas test ditemukan untuk ${prodCount} berkas kode produksi.`,
      impact: 'Regresi fitur, kesalahan validasi, dan bug keamanan tidak terdeteksi sebelum rilis.',
      recommendation: `Tambahkan minimal unit & integration test pada alur kritis menggunakan ${ctx.stack.testingGuidelines.frameworks.join(' / ')}.`,
    })
  } else {
    checks.push({ id: 'test-presence', title: `Automated test suite tersedia (${testFiles.length} berkas)`, status: 'PASS' })

    // 2. Test-to-source ratio
    const ratio = prodCount > 0 ? testFiles.length / prodCount : 1
    if (prodCount >= 10 && ratio < 0.15) {
      checks.push({ id: 'test-ratio', title: 'Proporsi cakupan berkas test terhadap modul kode', status: 'WARNING' })
      findings.push({
        priority: 'P2',
        title: `Rasio berkas test rendah (${testFiles.length} test untuk ${prodCount} berkas produksi)`,
        file: null,
        line: null,
        evidence: `Rasio test/source = ${(ratio * 100).toFixed(1)}% (<15%).`,
        impact: 'Sebagian besar modul kemungkinan tidak terlindungi dari regresi.',
        recommendation: 'Prioritaskan pengujian pada modul autentikasi, transaksi/CRUD utama, dan validasi input.',
      })
    } else {
      checks.push({ id: 'test-ratio', title: 'Proporsi berkas test memadai', status: 'PASS' })
    }

    // 3. Anti-slop testing checks (slop-ai-indo-test T-01..T-05)
    let trivialAssertions = 0
    let skippedTests = 0
    let hasErrorCaseTest = false

    for (const tf of testFiles) {
      const content = ctx.readFile(tf.rel)
      if (!content) continue

      const triv = findLineMatches(
        content,
        /expect\(\s*(?:true|1)\s*\)\.toBe\(\s*(?:true|1)\s*\)|\$this->assertTrue\(\s*true\s*\)|assert\.strictEqual\(\s*true\s*,\s*true\s*\)/,
        2,
      )
      for (const m of triv) {
        trivialAssertions++
        findings.push({
          priority: 'P1',
          title: '[T-01] Asersi hampa/trivial dalam test suite',
          file: tf.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Memberikan status lulus palsu meskipun logika produksi rusak.',
          recommendation: 'Ganti dengan asersi terhadap nilai keluaran nyata, perubahan state, atau status HTTP aktual.',
        })
      }

      const skips = findLineMatches(content, /\b(?:it|test|describe)\.skip\s*\(|\bmarkTestSkipped\s*\(|skip:\s*true\b/, 3)
      skippedTests += skips.length

      if (/\b(?:400|401|403|404|422|500|rejects|toThrow|expectException|assertStatus\(\s*4\d\d|invalid|error|fail|gagal|ditolak)\b/i.test(content)) {
        hasErrorCaseTest = true
      }
    }

    checks.push({ id: 'test-no-trivial', title: 'Bebas asersi hampa (T-01)', status: trivialAssertions === 0 ? 'PASS' : 'FAIL' })

    if (skippedTests > 0) {
      checks.push({ id: 'test-no-skips', title: 'Tidak ada test yang dinonaktifkan (skip)', status: 'WARNING' })
      findings.push({
        priority: 'P2',
        title: `Ditemukan ${skippedTests} skenario test yang di-skip`,
        file: null,
        line: null,
        evidence: `${skippedTests} pemanggilan skip/markTestSkipped terdeteksi pada berkas test.`,
        impact: 'Menurunkan keandalan verifikasi otomatis di CI.',
        recommendation: 'Aktifkan dan perbaiki test yang di-skip atau hapus skenario usang dengan alasan jelas.',
      })
    } else {
      checks.push({ id: 'test-no-skips', title: 'Tidak ada test yang di-skip', status: 'PASS' })
    }

    if (!hasErrorCaseTest) {
      checks.push({ id: 'test-failure-cases', title: 'Cakupan skenario kegagalan & boundary (T-03)', status: 'WARNING' })
      findings.push({
        priority: 'P2',
        title: '[T-03] Test suite tampak hanya menguji happy path',
        file: null,
        line: null,
        evidence: 'Tidak ditemukan indikasi pengujian status error (400/401/403/422), exception, atau input tidak valid.',
        impact: 'Bug produksi paling sering muncul pada input batas dan kondisi gagal.',
        recommendation: 'Tambahkan test case untuk validasi gagal, akses tanpa izin, dan kegagalan dependensi eksternal.',
      })
    } else {
      checks.push({ id: 'test-failure-cases', title: 'Cakupan skenario kegagalan & boundary (T-03)', status: 'PASS' })
    }
  }

  // 4. Optional opt-in live test execution (`--run-checks`)
  if (ctx.runChecks && testFiles.length > 0) {
    const testCmd = ctx.stack.safeCheckCommands?.find((c) => c.category === 'testing')
    if (testCmd) {
      const [bin, ...args] = testCmd.cmd.split(' ')
      const res = spawnSync(bin, args, {
        cwd: ctx.rootDir,
        encoding: 'utf8',
        timeout: 60000,
        shell: process.platform === 'win32',
      })
      if (res.error) {
        checks.push({
          id: 'test-live-execution',
          title: `Eksekusi perintah test (${testCmd.cmd})`,
          status: 'NOT VERIFIED',
          reason: `Perintah tidak dapat dijalankan di lingkungan ini: ${res.error.message}`,
          howToVerify: `Jalankan \`${testCmd.cmd}\` secara lokal di lingkungan runtime proyek.`,
        })
      } else if (res.status === 0) {
        checks.push({ id: 'test-live-execution', title: `Eksekusi test lulus (${testCmd.cmd})`, status: 'PASS' })
      } else {
        checks.push({ id: 'test-live-execution', title: `Eksekusi test gagal (${testCmd.cmd})`, status: 'FAIL' })
        findings.push({
          priority: 'P0',
          title: `Automated test suite gagal saat dijalankan (${testCmd.cmd})`,
          file: null,
          line: null,
          evidence: (res.stderr || res.stdout || `Exit code ${res.status}`).trim().slice(0, 300),
          impact: 'Kode gagal melewati verifikasi fungsional otomatis dan tidak layak rilis.',
          recommendation: `Perbaiki kegagalan test hingga \`${testCmd.cmd}\` lulus 100%.`,
        })
      }
    } else {
      checks.push({
        id: 'test-live-execution',
        title: 'Eksekusi live test suite',
        status: 'NOT VERIFIED',
        reason: 'Tidak ada perintah test default yang terdaftar untuk stack kustom ini.',
        howToVerify: 'Jalankan test runner proyek Anda secara manual dan dokumentasikan hasilnya.',
      })
    }
  } else {
    checks.push({
      id: 'test-live-execution',
      title: 'Eksekusi live test suite',
      status: 'NOT VERIFIED',
      reason: 'Audit berjalan dalam mode statis default (tanpa --run-checks).',
      howToVerify: `Jalankan \`npx slop-ai-indo audit --run-checks\` atau jalankan \`${ctx.stack.testingGuidelines.commands[0] || 'test command'}\` secara lokal.`,
    })
  }

  return { id: 'testing', applicable: true, checks, findings }
}
