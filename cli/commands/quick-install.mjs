import fs from 'node:fs'
import path from 'node:path'
import pc from 'picocolors'
import { intro, outro, select, multiselect, confirm, isCancel, cancel, log, spinner } from '@clack/prompts'
import { banner } from '../lib/banner.mjs'
import {
  CORE,
  AGENTS,
  skillSourceDir,
  resolveTargets,
  detectAgents,
  detectAgentDirs,
  detectExistingOtherSkills,
  detectConflicts,
  detectDuplicateReads,
  detectPluginDoors,
  installSkills,
  installedVersion,
  updatePointers,
  VERSION,
  DESIGN_PRESETS,
} from '../lib/install.mjs'
import { generateProjectMap } from '../lib/mapper.mjs'

function stop(message) {
  cancel(message)
  process.exit(0)
}

function displayDir(agent, location) {
  return location === 'global' ? `~/${agent.globalDir ?? agent.dir}` : agent.dir
}

export function printPluginDoors(found) {
  if (found.length === 0) return
  console.log('\nTerpasang sebagai plugin (memiliki salinan tersendiri, pembaruan dijalankan terpisah):')
  for (const p of found) {
    console.log(`  ${p.door.label}${p.version ? ` ${p.version}` : ''}`)
    console.log(`    ${p.door.update}`)
  }
}

export async function runQuickInstall({ extraSkills, showBanner = true, defaultSkills = null, presetOrder = null } = {}) {
  if (showBanner) {
    console.log(banner())
    intro('Pasang slop-ai-indo ke dalam lingkungan agen AI Anda')
  }

  if (!skillSourceDir()) {
    stop('Direktori sumber skill slop-ai-indo tidak ditemukan. Pasang ulang paket slop-ai-indo.')
  }

  log.step('Pilih Skill')
  console.log(`  ${pc.green('●')} ${pc.bold(CORE)}  ${pc.dim('filter inti 38 aturan, selalu aktif')}`)

  const initialSkills = Array.isArray(defaultSkills)
    ? defaultSkills.filter((s) => s !== CORE)
    : undefined

  const extra = await multiselect({
    message: 'Pilih skill tambahan yang ingin dipasang:',
    options: extraSkills,
    required: false,
    ...(initialSkills ? { initialValues: initialSkills } : {}),
  })
  if (isCancel(extra)) stop('Pemasangan dibatalkan.')
  const skills = [CORE, ...(extra ?? [])]

  log.step('Pilih Lokasi Target')
  const location = await select({
    message: 'Tentukan lokasi pemasangan skill:',
    options: [
      { value: 'project', label: 'Proyek ini saja (Rekomendasi)', hint: 'hanya disimpan di folder proyek saat ini' },
      { value: 'global', label: 'Global (Seluruh komputer)', hint: 'berlaku untuk seluruh proyek di profil pengguna' },
    ],
  })
  if (isCancel(location)) stop('Pemasangan dibatalkan.')

  let chosenPreset = presetOrder?.[0] ?? 'saas-n8n'
  let overwriteDesign = true
  if (location === 'project') {
    log.step('Pilih Preset Desain (DESIGN.md)')
    const hasExistingDesign = fs.existsSync(path.join(process.cwd(), 'DESIGN.md'))
    const orderedPresets = Array.isArray(presetOrder) && presetOrder.length > 0
      ? [
          ...presetOrder
            .map((val) => DESIGN_PRESETS.find((p) => p.value === val))
            .filter(Boolean),
          ...DESIGN_PRESETS.filter((p) => !presetOrder.includes(p.value)),
        ]
      : DESIGN_PRESETS

    const presetOptions = hasExistingDesign
      ? [
          { value: '__keep__', label: 'Pertahankan DESIGN.md yang sudah ada (Rekomendasi)', hint: 'tidak menimpa aturan desain bawaan proyek' },
          ...orderedPresets,
        ]
      : orderedPresets

    const preset = await select({
      message: 'Pilih arah visual dan standar estetika untuk proyek ini:',
      options: presetOptions,
      initialValue: hasExistingDesign ? '__keep__' : chosenPreset,
    })
    if (isCancel(preset)) stop('Pemasangan dibatalkan.')
    if (preset === '__keep__') {
      overwriteDesign = false
    } else {
      chosenPreset = preset
    }
  }

  log.step('Pilih Agen Coding')
  const detected = detectAgents(location)
  const chosen = await multiselect({
    message: 'Agen coding mana yang ingin dipasangi slop-ai-indo?',
    options: AGENTS.map((a) => ({
      value: a.id,
      label: a.label,
      hint: detected.includes(a.id) ? `ditemukan (${displayDir(a, location)})` : `akan membuat ${displayDir(a, location)}`,
    })),
    required: 'Pilih minimal satu agen coding.',
    initialValues: detected,
  })
  if (isCancel(chosen)) stop('Pemasangan dibatalkan.')

  let preferLegacyAgentDir = false
  if (location === 'project') {
    const { hasModern, hasLegacy } = detectAgentDirs(location)
    const usesSharedDir = AGENTS.some((a) => chosen.includes(a.id) && a.dir === '.agents/skills')
    if (usesSharedDir && hasModern && hasLegacy) {
      log.info('Terdeteksi .agents/ dan .agent/; memprioritaskan standar bersama .agents/skills.')
    } else if (usesSharedDir && hasLegacy && !hasModern) {
      const dirChoice = await select({
        message: 'Terdeteksi folder .agent/ (format lama) di proyek ini. Di mana skill bersama harus dipasang?',
        options: [
          { value: 'modern', label: 'Gunakan .agents/skills (Rekomendasi)', hint: 'standar bersama modern (Antigravity, Codex, Copilot)' },
          { value: 'legacy', label: 'Gabungkan ke .agent/skills yang sudah ada', hint: 'pertahankan struktur .agent/ bawaan proyek' },
        ],
      })
      if (isCancel(dirChoice)) stop('Pemasangan dibatalkan.')
      preferLegacyAgentDir = dirChoice === 'legacy'
    }
  }

  const targets = resolveTargets(location, chosen, { preferLegacyAgentDir })
  await log.message(
    'Memasang ke folder:\n' + targets.map((t) => '  ' + t.path).join('\n'),
    { symbol: pc.cyan('│') },
  )

  const otherSkills = detectExistingOtherSkills(targets)
  if (otherSkills.length > 0) {
    log.info(`Skill bawaan proyek ditemukan (${otherSkills.join(', ')}) - akan dipertahankan (mode merge).`)
  }

  const conflicts = detectConflicts({ skills, targets })
  let overwrite = false
  if (conflicts.length > 0) {
    const found = [...new Set(targets.map((t) => installedVersion(t.path)).filter(Boolean))]
    const have = found.length > 0 ? `slop-ai-indo ${found.join(' dan ')}` : 'versi lama yang belum memiliki penanda'
    log.warn(`Sudah terpasang sebelumnya: ${have}. Pemasang saat ini membawa v${VERSION}.`)

    const answer = await select({
      message: `${conflicts.length} folder skill sudah ada. Apa yang ingin dilakukan?`,
      options: [
        { value: 'overwrite', label: 'Timpa dengan versi baru', hint: `perbarui ke v${VERSION}` },
        { value: 'keep', label: 'Pertahankan yang sudah ada', hint: 'tetap di versi yang terpasang' },
      ],
    })
    if (isCancel(answer)) stop('Pemasangan dibatalkan.')
    overwrite = answer === 'overwrite'
  }

  const proceed = await confirm({
    message: `Pasang ${skills.length} skill sekarang?`,
    initialValue: true,
  })
  if (isCancel(proceed) || proceed === false) stop('Pemasangan dibatalkan.')

  const spin = spinner()
  spin.start('Menyalin berkas skill...')
  const written = installSkills({ skills, targets, overwrite })
  const pointers = location === 'project'
    ? updatePointers({ targets, skills, designPreset: chosenPreset, overwriteDesign })
    : []
  let mapResult = null
  if (location === 'project') {
    try {
      mapResult = generateProjectMap(process.cwd())
    } catch (err) {
      log.warn(`PROJECT_MAP.json dilewati: ${err.message}`)
    }
  }
  spin.stop('Penyalinan selesai.')

  if (pointers.length > 0) {
    log.step('Pointer konteks ditulis ke: ' + pointers.map((p) => path.basename(p)).join(', '))
  }
  if (mapResult) {
    log.step(`Peta proyek instan dibuat: PROJECT_MAP.json (${mapResult.totalFiles} berkas)`)
  }

  const agentCount = new Set(written.flatMap((w) => w.agents)).size
  if (written.length > 0) {
    outro(`Berhasil memasang ${written.length} skill ke dalam ${agentCount} folder agen.`)
    console.log(pc.dim('slop-ai-indo siap digunakan. Sesi agen berikutnya akan otomatis memuat aturan ini.'))
  } else {
    outro('Tidak ada skill baru yang disalin. Salinan yang ada dipertahankan.')
    console.log(pc.dim('Jika ingin memperbarui ke versi terbaru, jalankan kembali dan pilih "Timpa dengan versi baru".'))
  }

  if (location === 'project' && targets.some((t) => t.agents.some((a) => a.id === 'hermes'))) {
    log.warn('Hermes memerlukan satu langkah tambahan: jalankan `hermes skills trust` di proyek ini.')
  }

  for (const dup of detectDuplicateReads({ targets, location })) {
    log.warn(
      `${dup.agent.label} membaca kedua folder ${dup.paths.join(' dan ')}, dan slop-ai-indo kini ada di keduanya. ` +
        'Agen dapat memuat salah satu salinan secara acak. Hapus salah satunya untuk konsistensi.',
    )
  }

  printPluginDoors(detectPluginDoors())
}
