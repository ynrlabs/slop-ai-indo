import path from 'node:path'
import pc from 'picocolors'
import { detectProject } from '../lib/detector.mjs'
import { readProjectManifest } from '../lib/manifest.mjs'
import { detectAgents } from '../lib/install.mjs'
import { generateAiConfiguration } from '../lib/config-generator.mjs'

function parseArg(argv, prefix) {
  const found = argv.find((a) => a.startsWith(prefix))
  return found ? found.slice(prefix.length) : null
}

export async function runConfigCommand(argv = []) {
  const force = argv.includes('--force')
  const overwriteDesign = argv.includes('--overwrite-design')
  const rootDir = process.cwd()

  const detected = detectProject(rootDir)
  const manifest = readProjectManifest(rootDir)

  const stackId = parseArg(argv, '--stack=') || manifest?.stack?.id || detected.primaryStack.id
  const architectureId = parseArg(argv, '--arch=') || manifest?.architecture?.id || null
  const scale = parseArg(argv, '--scale=') || manifest?.project?.scale || 'production'
  const domain = parseArg(argv, '--domain=') || manifest?.project?.domainComplexity || 'workflow'
  const designPreset = parseArg(argv, '--preset=') || null
  const agentsOpt = parseArg(argv, '--agents=')
  const agentIds = agentsOpt
    ? agentsOpt.split(',').map((s) => s.trim()).filter(Boolean)
    : manifest?.agents?.length
      ? manifest.agents
      : detectAgents('project').length
        ? detectAgents('project')
        : ['antigravity']

  const res = generateAiConfiguration({
    rootDir,
    projectName: manifest?.project?.name || detected.projectName,
    mode: detected.mode,
    stackId,
    architectureId,
    scale,
    domain,
    prdPath: manifest?.artifacts?.prd || detected.existingAiArtifacts.prdPath,
    designPreset,
    overwriteDesign,
    overwriteRules: true,
    overwriteSkills: force,
    skills: manifest?.skills || null,
    agentIds,
    detected,
  })

  console.log(pc.green('\n✔ Konfigurasi AI spesifik proyek berhasil dihasilkan:'))
  console.log(`  Stack       : ${pc.bold(res.stack.name)} | Arsitektur: ${pc.bold(res.architecture.name)}`)
  console.log(`  Manifest    : ${pc.dim(path.relative(rootDir, res.manifestFile))}`)
  console.log(`  Rules       : ${pc.dim('.slop/rules/{development,architecture,testing}.md')}`)
  if (res.pointers.length > 0) {
    console.log(`  Pointers    : ${pc.dim(res.pointers.map((p) => path.basename(p)).join(', '))}`)
  }
  console.log(`  Project Map : ${pc.dim(`PROJECT_MAP.json (${res.mapResult.totalFiles} berkas)`)}\n`)
  return 0
}
