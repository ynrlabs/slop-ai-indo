import path from 'node:path'
import pc from 'picocolors'
import { detectProject } from '../lib/detector.mjs'

export function runDetectCommand(argv = []) {
  const isJson = argv.includes('--json')
  const targetArg = argv.find((a) => !a.startsWith('-'))
  const targetDir = targetArg ? path.resolve(targetArg) : process.cwd()

  try {
    const result = detectProject(targetDir)

    if (isJson) {
      console.log(JSON.stringify(result, null, 2))
      return 0
    }

    console.log(pc.bold(pc.cyan('\nslop-ai-indo detect: Analisis Proyek')))
    console.log(`  Proyek      : ${pc.bold(result.projectName)} (${result.mode === 'new' ? 'Proyek Baru / Kosong' : 'Proyek Existing'})`)
    console.log(`  Lokasi      : ${pc.dim(result.rootDir)}`)
    console.log(
      `  Teknologi   : ${pc.bold(result.primaryStack.name)} ` +
      `${result.primaryStack.version ? pc.dim(`(${result.primaryStack.version}) `) : ''}` +
      pc.green(`[confidence: ${result.primaryStack.confidence}%]`),
    )
    if (result.primaryStack.signals.length > 0) {
      console.log(`  Sinyal      : ${pc.dim(result.primaryStack.signals.join(', '))}`)
    }
    if (result.candidates.length > 1) {
      const others = result.candidates.slice(1).map((c) => `${c.name} (${c.confidence}%)`).join(', ')
      console.log(`  Kandidat    : ${pc.dim(others)}`)
    }
    console.log(`  Bahasa      : ${result.languages.length ? result.languages.join(', ') : '-'}`)
    console.log(`  Pkg Manager : ${result.packageManager || '-'}`)
    console.log(`  Database    : ${result.database.detected ? result.database.signals.join(', ') : 'Tidak terdeteksi'}`)
    console.log(
      `  Testing     : ${result.testing.hasTests ? `${result.testing.testFileCount} file` : 'Belum ada file test'}` +
      `${result.testing.runners.length ? ` (${result.testing.runners.join(', ')})` : ''}`,
    )
    if (result.existingArchitecture) {
      console.log(`  Arsitektur  : ${result.existingArchitecture.id} (${result.existingArchitecture.reason})`)
    }
    const ai = result.existingAiArtifacts
    const present = [
      ai.agentsMd && 'AGENTS.md',
      ai.claudeMd && 'CLAUDE.md',
      ai.geminiMd && 'GEMINI.md',
      ai.designMd && 'DESIGN.md',
      ai.prdPath,
      ai.projectMap && 'PROJECT_MAP.json',
      ai.slopManifest && '.slop/project.json',
      ai.auditReport,
    ].filter(Boolean)
    console.log(`  Artefak AI  : ${present.length ? present.join(', ') : 'Belum terkonfigurasi'}\n`)
    return 0
  } catch (err) {
    console.error(pc.red(`Gagal mendeteksi proyek: ${err.message}`))
    return 1
  }
}
