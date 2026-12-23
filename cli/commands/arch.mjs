import path from 'node:path'
import pc from 'picocolors'
import { select, isCancel, cancel, log } from '@clack/prompts'
import { detectProject } from '../lib/detector.mjs'
import { loadStacks, getStackById } from '../lib/knowledge.mjs'
import { readProjectManifest, writeProjectManifest } from '../lib/manifest.mjs'
import {
  PROJECT_SCALES,
  DOMAIN_COMPLEXITIES,
  recommendArchitectures,
  renderArchitectureGuideline,
  writeArchitectureGuideline,
} from '../lib/architecture.mjs'

function parseArg(argv, prefix) {
  const found = argv.find((a) => a.startsWith(prefix))
  return found ? found.slice(prefix.length) : null
}

export async function runArchCommand(argv = []) {
  const isJson = argv.includes('--json')
  const shouldWrite = argv.includes('--write')
  const targetArg = argv.find((a) => !a.startsWith('-'))
  const rootDir = targetArg ? path.resolve(targetArg) : process.cwd()

  const detected = detectProject(rootDir)
  const manifest = readProjectManifest(rootDir)

  let stackId = parseArg(argv, '--stack=') || manifest?.stack?.id || detected.primaryStack.id
  let scale = parseArg(argv, '--scale=') || manifest?.project?.scale || 'production'
  let domain = parseArg(argv, '--domain=') || manifest?.project?.domainComplexity || 'workflow'

  const nonInteractive = isJson || shouldWrite || !process.stdin.isTTY

  if (!nonInteractive) {
    const stacks = loadStacks()
    const pickedStack = await select({
      message: 'Pilih teknologi proyek:',
      options: stacks.map((s) => ({
        value: s.id,
        label: s.name,
        hint: s.id === detected.primaryStack.id && detected.primaryStack.confidence > 0
          ? `terdeteksi (${detected.primaryStack.confidence}%)`
          : s.category,
      })),
      initialValue: stackId,
    })
    if (isCancel(pickedStack)) {
      cancel('Dibatalkan.')
      return 0
    }
    stackId = pickedStack

    const pickedScale = await select({
      message: 'Pilih skala proyek:',
      options: PROJECT_SCALES,
      initialValue: scale,
    })
    if (isCancel(pickedScale)) {
      cancel('Dibatalkan.')
      return 0
    }
    scale = pickedScale

    const pickedDomain = await select({
      message: 'Pilih kompleksitas domain:',
      options: DOMAIN_COMPLEXITIES,
      initialValue: domain,
    })
    if (isCancel(pickedDomain)) {
      cancel('Dibatalkan.')
      return 0
    }
    domain = pickedDomain
  }

  const result = recommendArchitectures({
    stackId,
    scale,
    domain,
    existingArchitecture: detected.existingArchitecture,
  })

  if (isJson) {
    console.log(JSON.stringify(result, null, 2))
    return 0
  }

  let selected = result.primary
  if (!nonInteractive && result.recommendations.length > 0) {
    log.step(`Rekomendasi Arsitektur untuk ${result.stack.name} (${scale} / ${domain})`)
    const pickedArch = await select({
      message: 'Pilih arsitektur yang akan dijadikan acuan proyek:',
      options: result.recommendations.map((r, idx) => ({
        value: r.id,
        label: `${idx === 0 ? '(Rekomendasi) ' : ''}${r.name} [fit ${r.fitScore}/100]`,
        hint: r.reason.slice(0, 72),
      })),
      initialValue: result.primary?.id,
    })
    if (isCancel(pickedArch)) {
      cancel('Dibatalkan.')
      return 0
    }
    selected = result.recommendations.find((r) => r.id === pickedArch) || result.primary
  } else {
    console.log(pc.bold(pc.cyan(`\nslop-ai-indo arch: Rekomendasi untuk ${result.stack.name} (${scale}/${domain})`)))
    for (const [idx, rec] of result.recommendations.entries()) {
      console.log(`\n${idx + 1}. ${pc.bold(rec.name)} ${pc.green(`[fit ${rec.fitScore}/100]`)}`)
      console.log(`   Alasan    : ${rec.reason}`)
      console.log(`   Trade-off : ${rec.tradeoffs}`)
      if (rec.layerDiagram) console.log(`   Alur      : ${pc.dim(rec.layerDiagram)}`)
    }
    if (result.notRecommended.length > 0) {
      console.log(pc.yellow('\nTidak disarankan untuk stack ini:'))
      for (const nr of result.notRecommended) {
        console.log(`  - ${nr.id}: ${nr.reason}`)
      }
    }
  }

  if (selected && (!nonInteractive || shouldWrite)) {
    const stack = getStackById(stackId)
    const doc = renderArchitectureGuideline({
      projectName: detected.projectName,
      stack,
      recommendation: selected,
      scale,
      domain,
      mode: detected.mode,
      existingArchitecture: detected.existingArchitecture,
    })
    const written = writeArchitectureGuideline(rootDir, doc, { overwrite: true })
    writeProjectManifest(rootDir, {
      project: { name: detected.projectName, mode: detected.mode, scale, domainComplexity: domain },
      stack: { id: stack.id, name: stack.name },
      architecture: { id: selected.id, name: selected.name },
    })
    console.log(pc.green(`\n✔ Panduan arsitektur disimpan ke: ${written.path}`))
  }

  return 0
}
