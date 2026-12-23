import fs from 'node:fs'
import path from 'node:path'
import pc from 'picocolors'
import { text, select, confirm, isCancel, cancel, log } from '@clack/prompts'
import { detectProject } from '../lib/detector.mjs'
import { readProjectManifest, writeProjectManifest } from '../lib/manifest.mjs'
import { PROJECT_SCALES, DOMAIN_COMPLEXITIES } from '../lib/architecture.mjs'
import { generatePrd, validatePrdContent, writePrdFile } from '../lib/prd-generator.mjs'

function parseArg(argv, prefix) {
  const found = argv.find((a) => a.startsWith(prefix))
  return found ? found.slice(prefix.length) : null
}

export async function runPrdCommand(argv = []) {
  const isValidate = argv.includes('--validate')
  const isJson = argv.includes('--json')
  const isYes = argv.includes('--yes') || argv.includes('-y')
  const force = argv.includes('--force')
  const outputOpt = parseArg(argv, '--output=') || 'docs/PRD.md'
  const rootDir = process.cwd()

  if (isValidate) {
    const fileArg = argv.find((a) => !a.startsWith('-'))
    const candidate = fileArg
      ? path.resolve(rootDir, fileArg)
      : fs.existsSync(path.join(rootDir, 'docs', 'PRD.md'))
        ? path.join(rootDir, 'docs', 'PRD.md')
        : path.join(rootDir, 'PRD.md')

    if (!fs.existsSync(candidate)) {
      console.error(pc.red(`Berkas PRD tidak ditemukan: ${candidate}`))
      return 1
    }

    const content = fs.readFileSync(candidate, 'utf8')
    const report = validatePrdContent(content)
    if (isJson) {
      console.log(JSON.stringify({ file: candidate, ...report }, null, 2))
      return report.valid ? 0 : 1
    }

    console.log(pc.bold(pc.cyan(`\nslop-ai-indo prd --validate: ${path.relative(rootDir, candidate)}`)))
    console.log(`  Seksi Wajib  : ${report.presentSections.length}/${report.totalRequired}`)
    console.log(`  Skor PRD     : ${report.score}/100`)
    console.log(`  Placeholder  : ${report.unresolvedPlaceholders} item belum diisi`)
    if (report.missingSections.length > 0) {
      console.log(pc.red(`  Seksi Hilang : ${report.missingSections.join(', ')}`))
    }
    if (report.slopFindings.length > 0) {
      console.log(pc.red(`  Temuan Slop  : ${report.slopFindings.length} pelanggaran`))
      for (const f of report.slopFindings) {
        console.log(`    - baris ${f.line} [${f.ruleId}] ${f.name}`)
      }
    }
    console.log(report.valid ? pc.green('Status: VALID\n') : pc.red('Status: INVALID\n'))
    return report.valid ? 0 : 1
  }

  const detected = detectProject(rootDir)
  const manifest = readProjectManifest(rootDir)

  let projectName = parseArg(argv, '--name=') || manifest?.project?.name || detected.projectName
  let summary = parseArg(argv, '--summary=') || ''
  let scale = parseArg(argv, '--scale=') || manifest?.project?.scale || 'production'
  let domain = parseArg(argv, '--domain=') || manifest?.project?.domainComplexity || 'workflow'
  const stackId = parseArg(argv, '--stack=') || manifest?.stack?.id || detected.primaryStack.id
  const architectureId = parseArg(argv, '--arch=') || manifest?.architecture?.id || null
  let roles = parseArg(argv, '--roles=') || ''
  let features = parseArg(argv, '--features=') || ''
  let targetUsers = parseArg(argv, '--users=') || ''
  let overwrite = force

  const nonInteractive = isYes || !process.stdin.isTTY

  if (!nonInteractive) {
    log.step('Generator Product Requirements Document (PRD)')
    const nameAns = await text({
      message: 'Nama proyek:',
      initialValue: projectName,
      validate: (v) => (!v?.trim() ? 'Nama proyek wajib diisi.' : undefined),
    })
    if (isCancel(nameAns)) {
      cancel('Dibatalkan.')
      return 0
    }
    projectName = nameAns.trim()

    const summaryAns = await text({
      message: 'Ringkasan singkat masalah/tujuan aplikasi (opsional, Enter untuk scaffold):',
      placeholder: 'Contoh: Aplikasi manajemen inventaris multi-gudang untuk UMKM',
    })
    if (isCancel(summaryAns)) {
      cancel('Dibatalkan.')
      return 0
    }
    summary = summaryAns || ''

    const scaleAns = await select({
      message: 'Pilih skala dan kompleksitas PRD:',
      options: PROJECT_SCALES,
      initialValue: scale,
    })
    if (isCancel(scaleAns)) {
      cancel('Dibatalkan.')
      return 0
    }
    scale = scaleAns

    const domainAns = await select({
      message: 'Pilih karakter domain aplikasi:',
      options: DOMAIN_COMPLEXITIES,
      initialValue: domain,
    })
    if (isCancel(domainAns)) {
      cancel('Dibatalkan.')
      return 0
    }
    domain = domainAns

    const usersAns = await text({
      message: 'Target pengguna (pisahkan dengan koma, Enter untuk default):',
      placeholder: 'Kasir, Manajer Toko, Pemilik Usaha',
    })
    if (isCancel(usersAns)) {
      cancel('Dibatalkan.')
      return 0
    }
    targetUsers = usersAns || ''

    const rolesAns = await text({
      message: 'Peran pengguna / RBAC (pisahkan dengan koma, Enter untuk default):',
      placeholder: 'Admin, Staff, Viewer',
    })
    if (isCancel(rolesAns)) {
      cancel('Dibatalkan.')
      return 0
    }
    roles = rolesAns || ''

    const featuresAns = await text({
      message: 'Fitur inti utama (pisahkan dengan koma, Enter untuk default):',
      placeholder: 'Login & RBAC, Manajemen Produk, Transaksi POS, Laporan Penjualan',
    })
    if (isCancel(featuresAns)) {
      cancel('Dibatalkan.')
      return 0
    }
    features = featuresAns || ''

    const destPath = path.resolve(rootDir, outputOpt)
    if (fs.existsSync(destPath) && !overwrite) {
      const replaceAns = await confirm({
        message: `${outputOpt} sudah ada. Timpa berkas PRD yang sudah ada?`,
        initialValue: false,
      })
      if (isCancel(replaceAns)) {
        cancel('Dibatalkan.')
        return 0
      }
      overwrite = replaceAns
    }
  }

  const { content, meta } = generatePrd({
    projectName,
    summary,
    scale,
    domain,
    stackId,
    architectureId,
    targetUsers,
    roles,
    features,
    detected,
  })

  const writeRes = writePrdFile(rootDir, content, { output: outputOpt, overwrite })
  if (!writeRes.written) {
    console.log(pc.yellow(`PRD tidak ditimpa karena sudah ada: ${writeRes.path} (gunakan --force untuk menimpa).`))
    return 0
  }

  writeProjectManifest(rootDir, {
    project: { name: projectName, scale, domainComplexity: domain },
    stack: { id: meta.stackId },
    architecture: { id: meta.architectureId },
    artifacts: { prd: outputOpt.replace(/\\/g, '/') },
  })

  const validation = validatePrdContent(content)
  console.log(pc.green(`✔ PRD berhasil dibuat: ${writeRes.path}`))
  console.log(pc.dim(`  Seksi wajib: ${validation.presentSections.length}/${validation.totalRequired} | Placeholder tersisa: ${validation.unresolvedPlaceholders}`))
  return 0
}
