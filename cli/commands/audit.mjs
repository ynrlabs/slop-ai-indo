import path from 'node:path'
import pc from 'picocolors'
import { runProjectAudit } from '../lib/audit/engine.mjs'

function parseArg(argv, prefix) {
  const found = argv.find((a) => a.startsWith(prefix))
  return found ? found.slice(prefix.length) : null
}

export async function runAuditCommand(argv = []) {
  const isJson = argv.includes('--json')
  const noWrite = argv.includes('--no-write') || isJson
  const runChecks = argv.includes('--run-checks')
  const isCi = argv.includes('--ci')
  const format = parseArg(argv, '--format=') || 'both'
  const output = parseArg(argv, '--output=') || 'PROJECT_AUDIT_REPORT.md'
  const stackId = parseArg(argv, '--stack=') || undefined
  const minScoreRaw = parseArg(argv, '--min-score=')
  const minScore = minScoreRaw ? Number(minScoreRaw) : 75
  const targetArg = argv.find((a) => !a.startsWith('-'))
  const targetDir = targetArg ? path.resolve(targetArg) : process.cwd()

  try {
    const { report, written } = runProjectAudit(targetDir, {
      stackId,
      runChecks,
      format,
      output,
      writeArtifacts: !noWrite,
    })

    if (isJson) {
      console.log(JSON.stringify(report, null, 2))
    } else {
      const { summary, categories, project } = report
      const scoreColor = summary.overallScore >= 80 ? pc.green : summary.overallScore >= 60 ? pc.yellow : pc.red
      console.log(pc.bold(pc.cyan(`\nslop-ai-indo audit: ${project.name} (${project.stackName})`)))
      console.log(`  Overall Score : ${scoreColor(pc.bold(`${summary.overallScore}/100`))} (${summary.grade})`)
      console.log(`  Final Verdict : ${summary.counts.P0 > 0 ? pc.red(summary.verdict) : pc.bold(summary.verdict)}`)
      console.log(`  Coverage      : ${summary.verificationCoverage}% terverifikasi otomatis (${summary.counts.unverified} item NOT VERIFIED)`)
      console.log(`  Findings      : ${pc.red(`${summary.counts.P0} P0`)} | ${pc.yellow(`${summary.counts.P1} P1`)} | ${summary.counts.P2} P2 | ${summary.counts.P3} P3\n`)

      for (const c of categories) {
        const s = c.applicable ? `${String(c.score).padStart(3)}/100` : '   N/A '
        const color = !c.applicable ? pc.dim : c.score >= 80 ? pc.green : c.score >= 60 ? pc.yellow : pc.red
        console.log(`  ${c.name.padEnd(22)} ${color(s)}  [${c.status.padEnd(12)}]  bobot ${String(c.effectiveWeight).padStart(4)}%`)
      }

      if (summary.capsApplied.length > 0) {
        console.log(pc.yellow('\nAnti-inflation gates:'))
        for (const cap of summary.capsApplied) console.log(`  - ${cap}`)
      }

      if (written.markdownPath || written.jsonPath) {
        console.log('')
        if (written.markdownPath) console.log(pc.green(`✔ Laporan Markdown: ${written.markdownPath}`))
        if (written.jsonPath) console.log(pc.green(`✔ Data JSON Audit : ${written.jsonPath}`))
      }
      console.log('')
    }

    if (isCi) {
      const passed = report.summary.counts.P0 === 0 && report.summary.overallScore >= minScore
      return passed ? 0 : 1
    }
    return 0
  } catch (err) {
    console.error(pc.red(`Audit gagal: ${err.message}`))
    return 1
  }
}
