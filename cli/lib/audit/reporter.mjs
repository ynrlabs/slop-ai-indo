import fs from 'node:fs'
import path from 'node:path'

export function renderAuditMarkdown(report) {
  const { project, summary, categories, findings, unverified, roadmap } = report

  const lines = [
    `# Project Audit Report: ${project.name}`,
    '',
    `- **Generated At:** ${report.generatedAt}`,
    `- **Stack:** ${project.stackName} (\`${project.stack}\`)`,
    `- **Architecture:** ${project.architecture || 'Not configured / Detected automatically'}`,
    `- **Project Mode:** ${project.mode}`,
    `- **Files Scanned:** ${project.stats.totalFiles} files (${project.stats.productionCodeFiles} production code, ${project.stats.testCodeFiles} test files)`,
    '',
    '## A. Executive Summary',
    '',
    `- **Overall Project Score:** **${summary.overallScore}/100** (${summary.grade})`,
    `- **Final Verdict:** **${summary.verdict}**`,
    `- **Automated Verification Coverage:** ${summary.verificationCoverage}%`,
    `- **Findings Summary:** ${summary.counts.P0} P0 Critical, ${summary.counts.P1} P1 High, ${summary.counts.P2} P2 Medium, ${summary.counts.P3} P3 Low (${summary.counts.unverified} item \`NOT VERIFIED\`)`,
  ]

  if (summary.capsApplied.length > 0) {
    lines.push('', '### Anti-Inflation Scoring Gates Applied')
    for (const cap of summary.capsApplied) lines.push(`- ${cap}`)
  }

  lines.push(
    '',
    '## B. Category Scores',
    '',
    '| No | Category | Weight | Effective Weight | Verified / Total | Score | Status |',
    '|---|---|---:|---:|---:|---:|---|',
  )

  categories.forEach((c, idx) => {
    const scoreDisp = c.applicable ? `${c.score}/100` : 'N/A'
    const effDisp = c.applicable ? `${c.effectiveWeight}%` : '0%'
    const covDisp = c.applicable ? `${c.verifiedChecks}/${c.totalChecks}` : '-'
    lines.push(`| ${idx + 1} | ${c.name} | ${c.weight}% | ${effDisp} | ${covDisp} | ${scoreDisp} | ${c.status} |`)
  })

  const categoryNotes = categories.filter((c) => c.notes && c.notes.length > 0)
  if (categoryNotes.length > 0) {
    lines.push('', '### Category Scoring Notes')
    for (const c of categoryNotes) {
      for (const note of c.notes) lines.push(`- **${c.name}:** ${note}`)
    }
  }

  const critical = findings.filter((f) => f.priority === 'P0' || f.priority === 'P1')
  lines.push('', '## C. Critical & High Issues (P0 & P1)', '')
  if (critical.length === 0) {
    lines.push('Tidak ditemukan isu P0 Critical atau P1 High pada pemeriksaan statis saat ini.')
  } else {
    lines.push('| ID | Priority | Category | Location | Issue | Evidence | Recommendation |')
    lines.push('|---|---|---|---|---|---|---|')
    for (const f of critical) {
      const loc = f.file ? `\`${f.file}${f.line ? `:${f.line}` : ''}\`` : '-'
      const ev = String(f.evidence || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
      const rec = String(f.recommendation || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
      lines.push(`| ${f.id} | **${f.priority}** | ${f.categoryName} | ${loc} | ${f.title} | \`${ev.slice(0, 90)}\` | ${rec} |`)
    }
  }

  const warnings = findings.filter((f) => f.priority === 'P2' || f.priority === 'P3')
  lines.push('', '## D. Warnings & Suggestions (P2 & P3)', '')
  if (warnings.length === 0) {
    lines.push('Tidak ada warning P2/P3 pada pemeriksaan statis.')
  } else {
    lines.push('| ID | Priority | Category | Location | Issue | Recommendation |')
    lines.push('|---|---|---|---|---|---|')
    for (const f of warnings) {
      const loc = f.file ? `\`${f.file}${f.line ? `:${f.line}` : ''}\`` : '-'
      const rec = String(f.recommendation || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
      lines.push(`| ${f.id} | ${f.priority} | ${f.categoryName} | ${loc} | ${f.title} | ${rec} |`)
    }
  }

  lines.push('', '## E. Unverified Items (`NOT VERIFIED`)', '')
  if (unverified.length === 0) {
    lines.push('Seluruh item pemeriksaan berhasil diverifikasi.')
  } else {
    lines.push('Item berikut tidak dapat dibuktikan secara statis saja. Gunakan AI Agent dengan skill `slop-ai-indo-audit` atau pengujian manual untuk memverifikasinya:')
    lines.push('')
    for (const u of unverified) {
      lines.push(`- **[${u.categoryName}] ${u.title}:** ${u.reason} *Verifikasi:* ${u.howToVerify}`)
    }
  }

  lines.push('', '## F. Improvement Roadmap', '')
  for (const level of ['P0', 'P1', 'P2', 'P3']) {
    const items = roadmap[level] || []
    const label =
      level === 'P0'
        ? 'P0 - Critical (Harus segera diperbaiki sebelum rilis)'
        : level === 'P1'
          ? 'P1 - High (Prioritas utama sebelum produksi)'
          : level === 'P2'
            ? 'P2 - Medium (Peningkatan kualitas & stabilitas)'
            : 'P3 - Low (Optimasi & penyempurnaan)'
    lines.push(`### ${label}`)
    if (items.length === 0) {
      lines.push('- Tidak ada item pada tingkat prioritas ini.')
    } else {
      for (const item of items) {
        const loc = item.file ? ` (\`${item.file}${item.line ? `:${item.line}` : ''}\`)` : ''
        lines.push(`- **${item.id}**${loc}: ${item.title} -> ${item.recommendation}`)
      }
    }
    lines.push('')
  }

  lines.push(
    '---',
    '*Audit ini bersifat read-only. Tidak ada berkas kode sumber yang diubah secara otomatis.*',
    '',
  )

  return lines.join('\n')
}

export function writeAuditArtifacts(rootDir, report, { format = 'both', output = 'PROJECT_AUDIT_REPORT.md' } = {}) {
  const resolvedRoot = path.resolve(rootDir)
  const written = {}

  if (format === 'both' || format === 'json') {
    const jsonPath = path.join(resolvedRoot, '.slop', 'audit-latest.json')
    fs.mkdirSync(path.dirname(jsonPath), { recursive: true })
    fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n', 'utf8')
    written.jsonPath = jsonPath
  }

  if (format === 'both' || format === 'md') {
    const mdPath = path.resolve(resolvedRoot, output)
    fs.mkdirSync(path.dirname(mdPath), { recursive: true })
    fs.writeFileSync(mdPath, renderAuditMarkdown(report), 'utf8')
    written.markdownPath = mdPath
  }

  return written
}
