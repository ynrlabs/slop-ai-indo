import { lintContent } from '../../linter.mjs'

export function analyzeDocumentation(ctx) {
  const checks = []
  const findings = []

  // 1. README.md presence & substance
  const readme = ctx.readRootFile('README.md')
  if (!readme || readme.trim().split(/\r?\n/).length < 6) {
    checks.push({ id: 'doc-readme', title: 'Keberadaan dan substansi README.md', status: 'FAIL' })
    findings.push({
      priority: 'P1',
      title: 'README.md tidak ada atau hanya stub singkat (<6 baris)',
      file: readme ? 'README.md' : null,
      line: readme ? 1 : null,
      evidence: readme ? `README.md hanya memiliki ${readme.trim().split(/\r?\n/).length} baris.` : 'README.md tidak ditemukan di root proyek.',
      impact: 'Developer dan AI Agent tidak memiliki panduan instalasi, arsitektur, dan perintah eksekusi yang akurat.',
      recommendation: 'Lengkapi README.md dengan ringkasan lugas, prasyarat, langkah instalasi teruji, dan perintah run/test.',
    })
  } else {
    checks.push({ id: 'doc-readme', title: 'README.md tersedia dan substantif', status: 'PASS' })

    // Anti-slop docs check on README
    const readmeSlop = lintContent(readme, 'README.md').filter((f) => f.tier === 'Hard Gate')
    if (readmeSlop.length > 0) {
      checks.push({ id: 'doc-readme-honesty', title: 'Kejujuran README (bebas hype & metrik fiktif)', status: 'WARNING' })
      for (const s of readmeSlop.slice(0, 3)) {
        findings.push({
          priority: 'P2',
          title: `[${s.ruleId}] Dokumentasi README memuat ${s.name}`,
          file: 'README.md',
          line: s.line,
          evidence: s.snippet,
          impact: 'Menurunkan kredibilitas teknis dokumentasi (melanggar slop-ai-indo-docs).',
          recommendation: s.fix,
        })
      }
    } else {
      checks.push({ id: 'doc-readme-honesty', title: 'README bebas hype & metrik rekayasa', status: 'PASS' })
    }

    // Verify documented `npm run <script>` matches actual package.json scripts
    const pkgRaw = ctx.readRootFile('package.json')
    if (pkgRaw) {
      try {
        const pkg = JSON.parse(pkgRaw)
        const definedScripts = new Set(Object.keys(pkg.scripts || {}))
        const missingScripts = []
        for (const m of readme.matchAll(/\bnpm\s+run\s+([a-zA-Z0-9:_-]+)/g)) {
          const scriptName = m[1]
          if (!definedScripts.has(scriptName)) missingScripts.push(scriptName)
        }
        const uniqueMissing = [...new Set(missingScripts)]
        if (uniqueMissing.length > 0) {
          checks.push({ id: 'doc-script-accuracy', title: 'Akurasi perintah npm run di README vs package.json', status: 'WARNING' })
          findings.push({
            priority: 'P2',
            title: `README mendokumentasikan script npm yang tidak ada: ${uniqueMissing.join(', ')}`,
            file: 'README.md',
            line: 1,
            evidence: `Script tidak ditemukan di package.json: ${uniqueMissing.join(', ')}.`,
            impact: 'Panduan instalasi/eksekusi gagal saat diikuti oleh developer baru.',
            recommendation: 'Perbarui README.md agar hanya merujuk perintah yang benar-benar ada di package.json.',
          })
        } else {
          checks.push({ id: 'doc-script-accuracy', title: 'Akurasi perintah npm run di README', status: 'PASS' })
        }
      } catch {
        // Invalid package.json already caught elsewhere
      }
    }
  }

  // 2. PRD & Design/Architecture docs presence
  const hasPrd = ctx.hasFile('docs/PRD.md') || ctx.hasFile('PRD.md')
  if (hasPrd) {
    checks.push({ id: 'doc-prd', title: 'Product Requirements Document (PRD) tersedia', status: 'PASS' })
  } else {
    checks.push({ id: 'doc-prd', title: 'Product Requirements Document (PRD)', status: 'WARNING' })
    findings.push({
      priority: 'P3',
      title: 'Belum tersedia dokumen PRD sebagai acuan kebutuhan proyek',
      file: null,
      line: null,
      evidence: 'Tidak ditemukan docs/PRD.md maupun PRD.md.',
      impact: 'Cakupan fitur, role, dan acceptance criteria tidak terdokumentasi terpusat.',
      recommendation: 'Jalankan `npx slop-ai-indo prd` untuk membuat PRD terstruktur 13 bagian.',
    })
  }

  return { id: 'documentation', applicable: true, checks, findings }
}
