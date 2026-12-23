import { lintContent } from '../../linter.mjs'
import { findLineMatches } from '../context.mjs'

export function analyzeCodeQuality(ctx) {
  const checks = []
  const findings = []

  let hardGateCount = 0
  let purposeGateCount = 0
  let qualityLockCount = 0
  let debugLeftoverCount = 0
  let todoCount = 0

  for (const f of ctx.productionCodeFiles) {
    const content = ctx.readFile(f.rel)
    if (!content) continue

    const lintFindings = lintContent(content, f.rel)
    for (const lf of lintFindings) {
      if (lf.tier === 'Hard Gate') {
        hardGateCount++
        if (hardGateCount <= 15) {
          findings.push({
            priority: 'P1',
            title: `[${lf.ruleId}] ${lf.name}`,
            file: f.rel,
            line: lf.line,
            evidence: lf.snippet,
            impact: lf.description,
            recommendation: lf.fix,
          })
        }
      } else if (lf.tier === 'Purpose-Gate') {
        purposeGateCount++
        if (purposeGateCount <= 10) {
          findings.push({
            priority: 'P2',
            title: `[${lf.ruleId}] ${lf.name}`,
            file: f.rel,
            line: lf.line,
            evidence: lf.snippet,
            impact: lf.description,
            recommendation: lf.fix,
          })
        }
      } else {
        qualityLockCount++
        if (qualityLockCount <= 10) {
          findings.push({
            priority: 'P3',
            title: `[${lf.ruleId}] ${lf.name}`,
            file: f.rel,
            line: lf.line,
            evidence: lf.snippet,
            impact: lf.description,
            recommendation: lf.fix,
          })
        }
      }
    }

    // Debug leftovers in PHP (dd(), dump(), var_dump(), print_r())
    if (f.ext === '.php') {
      const debugMatches = findLineMatches(content, /(?<![.\w>])(?:dd|dump|var_dump|print_r)\s*\(/, 2)
      for (const m of debugMatches) {
        debugLeftoverCount++
        findings.push({
          priority: 'P2',
          title: 'Sisa fungsi debug produksi (dd/var_dump/print_r)',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Menghentikan alur eksekusi atau membocorkan struktur variabel internal ke output.',
          recommendation: 'Hapus pemanggilan debug mentah dan gunakan logger terstruktur resmi proyek.',
        })
      }
    }

    const todos = findLineMatches(content, /\/\/\s*(?:TODO|FIXME|HACK)\b/i, 5)
    todoCount += todos.length
  }

  checks.push({ id: 'cq-slop-hard-gate', title: 'Kepatuhan linter Hard Gate (slop-lint)', status: hardGateCount === 0 ? 'PASS' : 'FAIL' })
  checks.push({ id: 'cq-slop-purpose-quality', title: 'Kepatuhan Purpose-Gate & Quality Locks', status: purposeGateCount === 0 && qualityLockCount === 0 ? 'PASS' : 'WARNING' })
  checks.push({ id: 'cq-debug-leftovers', title: 'Kebersihan dari sisa fungsi debug (dd/var_dump)', status: debugLeftoverCount === 0 ? 'PASS' : 'WARNING' })

  if (todoCount >= 8) {
    checks.push({ id: 'cq-todo-debt', title: 'Kepadatan penanda TODO/FIXME', status: 'WARNING' })
    findings.push({
      priority: 'P3',
      title: `Ditemukan ${todoCount}+ penanda TODO/FIXME di kode produksi`,
      file: null,
      line: null,
      evidence: `${todoCount} komentar TODO/FIXME ditemukan pada pemindaian berkas produksi.`,
      impact: 'Mengindikasikan implementasi parsial atau technical debt yang belum dilacak di issue tracker.',
      recommendation: 'Selesaikan pekerjaan tertunda atau pindahkan ke backlog terstruktur dan hapus komentar usang.',
    })
  } else {
    checks.push({ id: 'cq-todo-debt', title: 'Kepadatan penanda TODO/FIXME terkendali', status: 'PASS' })
  }

  // Check presence of static linter / analyzer config
  const hasLinterConfig =
    ctx.hasFile('eslint.config.js') ||
    ctx.hasFile('eslint.config.mjs') ||
    ctx.hasFile('.eslintrc.json') ||
    ctx.hasFile('.eslintrc.js') ||
    ctx.hasFile('phpstan.neon') ||
    ctx.hasFile('phpstan.neon.dist') ||
    ctx.hasFile('analysis_options.yaml') ||
    ctx.hasFile('pint.json')

  if (hasLinterConfig) {
    checks.push({ id: 'cq-static-config', title: 'Konfigurasi static analyzer / linter bawaan stack tersedia', status: 'PASS' })
  } else {
    checks.push({ id: 'cq-static-config', title: 'Konfigurasi static analyzer / linter bawaan stack', status: 'WARNING' })
    findings.push({
      priority: 'P3',
      title: 'Belum ditemukan konfigurasi static analyzer standar stack',
      file: null,
      line: null,
      evidence: 'Tidak ditemukan eslint.config.*, phpstan.neon, pint.json, atau analysis_options.yaml.',
      impact: 'Konsistensi gaya dan deteksi dini type error hanya bergantung pada review manual.',
      recommendation: 'Tambahkan linter/analyzer standar stack (ESLint, PHPStan/Pint, atau Dart analysis_options.yaml).',
    })
  }

  return { id: 'code-quality', applicable: true, checks, findings }
}
