import fs from 'node:fs'
import path from 'node:path'
import pc from 'picocolors'
import { intro, outro, select, multiselect, text, confirm, isCancel, cancel, log, spinner } from '@clack/prompts'
import { banner } from '../lib/banner.mjs'
import {
  CORE,
  AGENTS,
  DESIGN_PRESETS,
  skillSourceDir,
  detectAgents,
  detectAgentDirs,
  detectDuplicateReads,
  detectPluginDoors,
  resolveTargets,
} from '../lib/install.mjs'
import { loadStacks, getStackById } from '../lib/knowledge.mjs'
import { detectProject } from '../lib/detector.mjs'
import { readProjectManifest } from '../lib/manifest.mjs'
import { PROJECT_SCALES, DOMAIN_COMPLEXITIES, recommendArchitectures } from '../lib/architecture.mjs'
import { generatePrd, writePrdFile } from '../lib/prd-generator.mjs'
import { generateAiConfiguration } from '../lib/config-generator.mjs'
import { runQuickInstall, printPluginDoors } from './quick-install.mjs'

function stop(message) {
  cancel(message)
  process.exit(0)
}

function parseArg(argv, prefix) {
  const found = argv.find((a) => a.startsWith(prefix))
  return found ? found.slice(prefix.length) : null
}

function displayDir(agent) {
  return agent.dir
}

export async function runInitCommand({ argv = [], extraSkills = [], forceFullWizard = false } = {}) {
  const rootDir = process.cwd()
  const isYes = argv.includes('--yes') || argv.includes('-y')

  if (!skillSourceDir()) {
    console.error(pc.red('Direktori sumber skill slop-ai-indo tidak ditemukan. Pasang ulang paket slop-ai-indo.'))
    return 1
  }

  const detected = detectProject(rootDir)
  const existingManifest = readProjectManifest(rootDir)

  // Non-interactive automated setup (`npx slop-ai-indo init --yes ...`)
  if (isYes) {
    const stackId = parseArg(argv, '--stack=') || existingManifest?.stack?.id || detected.primaryStack.id
    const architectureId = parseArg(argv, '--arch=') || existingManifest?.architecture?.id || null
    const scale = parseArg(argv, '--scale=') || existingManifest?.project?.scale || 'production'
    const domain = parseArg(argv, '--domain=') || existingManifest?.project?.domainComplexity || 'workflow'
    const designPreset = parseArg(argv, '--preset=') || null
    const agentsArg = parseArg(argv, '--agents=')
    const agentIds = agentsArg
      ? agentsArg.split(',').map((s) => s.trim()).filter(Boolean)
      : detectAgents('project').length
        ? detectAgents('project')
        : ['antigravity']

    let prdPath = existingManifest?.artifacts?.prd || detected.existingAiArtifacts.prdPath
    if (argv.includes('--with-prd') && !prdPath) {
      const prdRes = generatePrd({
        projectName: detected.projectName,
        scale,
        domain,
        stackId,
        architectureId,
        detected,
      })
      const writtenPrd = writePrdFile(rootDir, prdRes.content, { output: 'docs/PRD.md', overwrite: false })
      if (writtenPrd.written) prdPath = 'docs/PRD.md'
    }

    const res = generateAiConfiguration({
      rootDir,
      projectName: detected.projectName,
      mode: detected.mode,
      stackId,
      architectureId,
      scale,
      domain,
      prdPath,
      designPreset,
      overwriteDesign: argv.includes('--overwrite-design'),
      overwriteRules: true,
      overwriteSkills: true,
      agentIds,
      detected,
    })

    console.log(pc.green('✔ Inisialisasi AI Project Engineering Toolkit selesai.'))
    console.log(`  Stack       : ${res.stack.name} | Arsitektur: ${res.architecture.name} | Skala: ${scale}`)
    console.log(`  Artefak     : .slop/project.json, .slop/rules/*, PROJECT_MAP.json (${res.mapResult.totalFiles} berkas)`)
    if (prdPath) console.log(`  PRD         : ${prdPath}`)
    return 0
  }

  if (!process.stdin.isTTY) {
    console.error('slop-ai-indo: Pemasang ini memerlukan terminal interaktif. Jalankan di shell interaktif atau gunakan `npx slop-ai-indo init --yes`.')
    return 1
  }

  console.log(banner())
  intro('AI Project Engineering Toolkit: Setup, Arsitektur, PRD, Konfigurasi AI & Audit')

  // Step 1: Project Detection summary
  log.step('1. Deteksi Proyek')
  const modeLabel = detected.mode === 'new' ? 'Proyek Baru / Kosong' : 'Proyek Existing'
  const stackSummary = detected.primaryStack.confidence > 0
    ? `${detected.primaryStack.name}${detected.primaryStack.version ? ` (${detected.primaryStack.version})` : ''} [confidence ${detected.primaryStack.confidence}%]`
    : 'Belum terdeteksi otomatis (akan dipilih manual)'
  log.info(
    `Proyek: ${detected.projectName} (${modeLabel})\n` +
    `Teknologi terdeteksi: ${stackSummary}\n` +
    `File terpetakan: ${detected.stats.totalFiles} berkas | Test: ${detected.testing.hasTests ? `${detected.testing.testFileCount} file` : 'belum ada'}`,
  )

  if (!forceFullWizard) {
    const workflowMode = await select({
      message: 'Pilih mode eksekusi slop-ai-indo:',
      options: [
        { value: 'full', label: 'Full Project Engineering Setup (Rekomendasi)', hint: 'Teknologi -> Arsitektur -> PRD -> Konfigurasi AI -> Skills -> Map -> Audit' },
        { value: 'quick', label: 'Quick Skills & Design Install', hint: 'Alur cepat v1.6.0: pasang skill + DESIGN.md + PROJECT_MAP.json' },
        { value: 'audit', label: 'Run Project Audit & Scoring', hint: 'Audit 9 kategori berbasis bukti & skor 0-100 tanpa mengubah kode' },
      ],
    })
    if (isCancel(workflowMode)) stop('Operasi dibatalkan.')

    if (workflowMode === 'quick') {
      const stack = getStackById(detected.primaryStack.id)
      await runQuickInstall({
        extraSkills,
        showBanner: false,
        defaultSkills: stack?.defaultSkills || null,
        presetOrder: stack?.recommendedDesignPresets || null,
      })
      return 0
    }

    if (workflowMode === 'audit') {
      try {
        const { runAuditCommand } = await import('./audit.mjs')
        return await runAuditCommand([])
      } catch (err) {
        log.error(`Modul audit belum tersedia: ${err.message}`)
        return 1
      }
    }
  }

  // Step 2: Technology Selection
  log.step('2. Pilih Teknologi Proyek')
  const stacks = loadStacks()
  const stackId = await select({
    message: 'Pilih jenis teknologi / framework proyek:',
    options: stacks.map((s) => ({
      value: s.id,
      label: s.name,
      hint: s.id === detected.primaryStack.id && detected.primaryStack.confidence > 0
        ? `terdeteksi (${detected.primaryStack.confidence}%) - ${s.description.slice(0, 48)}`
        : s.description.slice(0, 64),
    })),
    initialValue: existingManifest?.stack?.id || detected.primaryStack.id,
  })
  if (isCancel(stackId)) stop('Inisialisasi dibatalkan.')
  const stack = getStackById(stackId)

  // Step 3: Scale, Domain & Architecture Recommendation
  log.step('3. Rekomendasi Arsitektur')
  const scale = await select({
    message: 'Skala proyek saat ini:',
    options: PROJECT_SCALES,
    initialValue: existingManifest?.project?.scale || 'production',
  })
  if (isCancel(scale)) stop('Inisialisasi dibatalkan.')

  const domain = await select({
    message: 'Karakter kompleksitas domain:',
    options: DOMAIN_COMPLEXITIES,
    initialValue: existingManifest?.project?.domainComplexity || 'workflow',
  })
  if (isCancel(domain)) stop('Inisialisasi dibatalkan.')

  const archResult = recommendArchitectures({
    stackId: stack.id,
    scale,
    domain,
    existingArchitecture: detected.existingArchitecture,
  })

  if (archResult.notRecommended.length > 0) {
    log.info(
      'Catatan arsitektur: ' +
      archResult.notRecommended.map((nr) => `hindari ${nr.id} (${nr.reason})`).join('; '),
    )
  }

  const architectureId = await select({
    message: `Pilih arsitektur acuan untuk ${stack.name}:`,
    options: archResult.recommendations.map((r, idx) => ({
      value: r.id,
      label: `${idx === 0 ? '(Rekomendasi) ' : ''}${r.name} [fit ${r.fitScore}/100]`,
      hint: r.reason.slice(0, 74),
    })),
    initialValue: existingManifest?.architecture?.id || archResult.primary?.id,
  })
  if (isCancel(architectureId)) stop('Inisialisasi dibatalkan.')

  // Step 4: Project Requirements / PRD
  log.step('4. Product Requirements Document (PRD)')
  const existingPrd = existingManifest?.artifacts?.prd || detected.existingAiArtifacts.prdPath
  const prdOptions = existingPrd
    ? [
        { value: 'keep', label: `Pertahankan PRD existing (${existingPrd})`, hint: 'tidak menimpa dokumen PRD saat ini' },
        { value: 'scaffold', label: 'Buat draft PRD baru berbasis stack & arsitektur', hint: 'menyimpan ke docs/PRD.md' },
        { value: 'guided', label: 'Buat PRD interaktif terpandu', hint: 'isi ringkasan, peran, dan fitur inti' },
      ]
    : [
        { value: 'guided', label: 'Buat PRD interaktif terpandu (Rekomendasi)', hint: '13 seksi wajib sesuai skala & stack' },
        { value: 'scaffold', label: 'Buat scaffold PRD cepat', hint: 'siap dilengkapi bersama AI Agent di docs/PRD.md' },
        { value: 'skip', label: 'Lewati pembuatan PRD untuk saat ini', hint: 'bisa dibuat nanti lewat `npx slop-ai-indo prd`' },
      ]

  const prdChoice = await select({
    message: 'Bagaimana Anda ingin menyiapkan PRD proyek?',
    options: prdOptions,
  })
  if (isCancel(prdChoice)) stop('Inisialisasi dibatalkan.')

  let prdPath = existingPrd
  let prdContentToWrite = null
  let overwritePrd = false

  if (prdChoice === 'guided' || prdChoice === 'scaffold') {
    let summary = ''
    let roles = ''
    let features = ''
    if (prdChoice === 'guided') {
      const sAns = await text({
        message: 'Ringkasan masalah/tujuan utama proyek (Enter untuk default):',
        placeholder: 'Contoh: Platform kasir dan stok multi-cabang untuk UMKM',
      })
      if (isCancel(sAns)) stop('Inisialisasi dibatalkan.')
      summary = sAns || ''

      const rAns = await text({
        message: 'Peran pengguna / roles (pisahkan koma, Enter untuk default):',
        placeholder: 'Admin, Kasir, Pemilik',
      })
      if (isCancel(rAns)) stop('Inisialisasi dibatalkan.')
      roles = rAns || ''

      const fAns = await text({
        message: 'Fitur inti utama (pisahkan koma, Enter untuk default):',
        placeholder: 'Autentikasi, Katalog Produk, Transaksi, Laporan Harian',
      })
      if (isCancel(fAns)) stop('Inisialisasi dibatalkan.')
      features = fAns || ''
    }

    const prdOut = generatePrd({
      projectName: detected.projectName,
      summary,
      scale,
      domain,
      stackId: stack.id,
      architectureId,
      roles,
      features,
      detected,
    })
    prdContentToWrite = prdOut.content
    prdPath = 'docs/PRD.md'
    overwritePrd = fs.existsSync(path.join(rootDir, prdPath))
  }

  // Step 5: Design Preset, Skills & Agents
  log.step('5. Konfigurasi AI, DESIGN.md & Skills')
  const hasExistingDesign = fs.existsSync(path.join(rootDir, 'DESIGN.md'))
  const recPresets = stack.recommendedDesignPresets || []
  const orderedPresets = [
    ...recPresets.map((v) => DESIGN_PRESETS.find((p) => p.value === v)).filter(Boolean),
    ...DESIGN_PRESETS.filter((p) => !recPresets.includes(p.value)),
  ]
  const presetOptions = hasExistingDesign
    ? [
        { value: '__keep__', label: 'Pertahankan DESIGN.md yang sudah ada (Rekomendasi)', hint: 'tidak menimpa panduan desain proyek' },
        ...orderedPresets,
      ]
    : orderedPresets

  const chosenPreset = await select({
    message: `Pilih preset DESIGN.md (diurutkan sesuai ${stack.name}):`,
    options: presetOptions,
    initialValue: hasExistingDesign ? '__keep__' : orderedPresets[0]?.value,
  })
  if (isCancel(chosenPreset)) stop('Inisialisasi dibatalkan.')
  const overwriteDesign = chosenPreset !== '__keep__'

  const defaultExtras = (stack.defaultSkills || []).filter((s) => s !== CORE)
  const chosenExtras = await multiselect({
    message: `Pilih skill modular (pra-pilih sesuai ${stack.name}):`,
    options: extraSkills,
    initialValues: defaultExtras,
    required: false,
  })
  if (isCancel(chosenExtras)) stop('Inisialisasi dibatalkan.')
  const selectedSkills = [CORE, ...(chosenExtras ?? [])]

  const detectedAgents = detectAgents('project')
  const chosenAgents = await multiselect({
    message: 'Pilih agen coding target:',
    options: AGENTS.map((a) => ({
      value: a.id,
      label: a.label,
      hint: detectedAgents.includes(a.id) ? `ditemukan (${displayDir(a)})` : `akan membuat ${displayDir(a)}`,
    })),
    required: 'Pilih minimal satu agen coding.',
    initialValues: detectedAgents.length ? detectedAgents : ['antigravity'],
  })
  if (isCancel(chosenAgents)) stop('Inisialisasi dibatalkan.')

  let preferLegacyAgentDir = false
  const { hasModern, hasLegacy } = detectAgentDirs('project')
  const usesSharedDir = AGENTS.some((a) => chosenAgents.includes(a.id) && a.dir === '.agents/skills')
  if (usesSharedDir && hasLegacy && !hasModern) {
    const dirChoice = await select({
      message: 'Terdeteksi folder .agent/ (format lama). Di mana skill bersama dipasang?',
      options: [
        { value: 'modern', label: 'Gunakan .agents/skills (Rekomendasi)' },
        { value: 'legacy', label: 'Gabungkan ke .agent/skills yang sudah ada' },
      ],
    })
    if (isCancel(dirChoice)) stop('Inisialisasi dibatalkan.')
    preferLegacyAgentDir = dirChoice === 'legacy'
  }

  const proceed = await confirm({
    message: `Generate konfigurasi AI (${stack.name} + ${architectureId}), pasang ${selectedSkills.length} skill, dan buat PROJECT_MAP.json?`,
    initialValue: true,
  })
  if (isCancel(proceed) || !proceed) stop('Inisialisasi dibatalkan.')

  // Step 6 & 7: Execute generation
  const spin = spinner()
  spin.start('Menghasilkan konfigurasi AI, memasang skill, dan memetakan proyek...')
  if (prdContentToWrite) {
    writePrdFile(rootDir, prdContentToWrite, { output: prdPath, overwrite: overwritePrd })
  }
  const configRes = generateAiConfiguration({
    rootDir,
    projectName: detected.projectName,
    mode: detected.mode,
    stackId: stack.id,
    architectureId,
    scale,
    domain,
    prdPath,
    designPreset: overwriteDesign ? chosenPreset : recPresets[0] || 'saas-n8n',
    overwriteDesign,
    overwriteRules: true,
    overwriteSkills: true,
    skills: selectedSkills,
    agentIds: chosenAgents,
    preferLegacyAgentDir,
    detected,
  })
  spin.stop('Setup selesai.')

  log.step('Artefak Proyek Dihasilkan')
  console.log(`  ${pc.green('✔')} .slop/project.json`)
  console.log(`  ${pc.green('✔')} .slop/rules/development.md, architecture.md, testing.md`)
  if (prdPath) console.log(`  ${pc.green('✔')} ${prdPath}`)
  console.log(`  ${pc.green('✔')} PROJECT_MAP.json (${configRes.mapResult.totalFiles} berkas)`)
  if (configRes.pointers.length > 0) {
    console.log(`  ${pc.green('✔')} Pointer konteks: ${configRes.pointers.map((p) => path.basename(p)).join(', ')}`)
  }

  for (const dup of detectDuplicateReads({ targets: resolveTargets('project', chosenAgents, { preferLegacyAgentDir }), location: 'project' })) {
    log.warn(`${dup.agent.label} membaca kedua folder ${dup.paths.join(' dan ')}. Pertimbangkan menghapus salah satunya untuk konsistensi.`)
  }

  // Step 8: Optional immediate audit for existing projects
  if (detected.mode === 'existing') {
    const runAuditNow = await confirm({
      message: 'Jalankan Project Audit & Scoring sekarang (read-only, tanpa mengubah kode)?',
      initialValue: true,
    })
    if (!isCancel(runAuditNow) && runAuditNow) {
      try {
        const { runAuditCommand } = await import('./audit.mjs')
        await runAuditCommand([])
      } catch {
        log.info('Jalankan `npx slop-ai-indo audit` kapan saja untuk evaluasi 9 kategori.')
      }
    }
  }

  outro('Development Guidelines Ready. Sesi AI Agent berikutnya akan otomatis membaca konteks proyek ini.')
  printPluginDoors(detectPluginDoors())
  return 0
}
