#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pc from 'picocolors'
import {
  detectPluginDoors,
  updateAll,
  VERSION,
} from './lib/install.mjs'
import { runInitCommand } from './commands/init.mjs'
import { printPluginDoors } from './commands/quick-install.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export const EXTRA_SKILLS = [
  { value: 'slop-ai-indo-ui', label: 'slop-ai-indo-ui', hint: 'Desain visual, warna, dan tata letak kanvas terang' },
  { value: 'slop-ai-indo-copywriting', label: 'slop-ai-indo-copywriting', hint: 'Copywriting, judul, anti kata klise AI, dan tone' },
  { value: 'slop-ai-indo-human', label: 'slop-ai-indo-human', hint: 'Aksesibilitas WCAG AA dan alat pemeriksa kontras' },
  { value: 'slop-ai-indo-layoutmobile', label: 'slop-ai-indo-layoutmobile', hint: 'Responsivitas mobile, breakpoint, dan area sentuh' },
  { value: 'slop-ai-indo-code', label: 'slop-ai-indo-code', hint: 'Higienitas komentar kode dan pencegahan boilerplate' },
  { value: 'slop-ai-indo-security', label: 'slop-ai-indo-security', hint: 'Audit keamanan komprehensif dan review kerentanan' },
  { value: 'slop-ai-indo-audit', label: 'slop-ai-indo-audit', hint: 'Audit proyek menyeluruh & scoring objektif 9 kategori berbasis bukti' },
  { value: 'slop-ai-indo-docs', label: 'slop-ai-indo-docs', hint: 'Dokumentasi teknis, PRD, dan panduan API jujur' },
  { value: 'slop-ai-indo-identity', label: 'slop-ai-indo-identity', hint: 'Identitas produk, branding unik, dan anti penjiplakan' },
  { value: 'slop-ai-indo-backend', label: 'slop-ai-indo-backend', hint: 'Arsitektur backend, REST API, dan query database' },
  { value: 'slop-ai-indo-test', label: 'slop-ai-indo-test', hint: 'Pengujian otomatis, unit test, dan anti mock palsu' },
  { value: 'slop-ai-indo-concise', label: 'slop-ai-indo-concise', hint: 'Komunikasi ringkas, hemat token, dan anti obrolan klise (ala Caveman)' },
]

async function dispatchSubcommand(cmd, argv) {
  if (cmd === 'init') {
    process.exit(await runInitCommand({ argv: argv.slice(1), extraSkills: EXTRA_SKILLS, forceFullWizard: true }))
  }

  if (cmd === 'detect') {
    const { runDetectCommand } = await import('./commands/detect.mjs')
    process.exit(runDetectCommand(argv.slice(1)))
  }

  if (cmd === 'arch') {
    const { runArchCommand } = await import('./commands/arch.mjs')
    process.exit(await runArchCommand(argv.slice(1)))
  }

  if (cmd === 'prd') {
    const { runPrdCommand } = await import('./commands/prd.mjs')
    process.exit(await runPrdCommand(argv.slice(1)))
  }

  if (cmd === 'config') {
    const { runConfigCommand } = await import('./commands/config.mjs')
    process.exit(await runConfigCommand(argv.slice(1)))
  }

  if (cmd === 'audit') {
    const { runAuditCommand } = await import('./commands/audit.mjs')
    process.exit(await runAuditCommand(argv.slice(1)))
  }

  if (cmd === 'lint' || argv.includes('--lint')) {
    const { spawnSync } = await import('node:child_process')
    const lintBin = path.join(__dirname, 'bin', 'slop-lint.mjs')
    const lintArgs = argv.filter((a) => a !== 'lint' && a !== '--lint')
    const res = spawnSync(process.execPath, [lintBin, ...lintArgs], { stdio: 'inherit' })
    process.exit(res.status ?? 0)
  }

  if (cmd === 'mcp' || argv.includes('--mcp')) {
    const { spawnSync } = await import('node:child_process')
    const mcpBin = path.join(__dirname, 'bin', 'slop-mcp.mjs')
    const res = spawnSync(process.execPath, [mcpBin], { stdio: 'inherit' })
    process.exit(res.status ?? 0)
  }

  if (cmd === 'map' || argv.includes('--map')) {
    const { generateProjectMap } = await import('./lib/mapper.mjs')
    const targetDir = argv[1] && !argv[1].startsWith('-')
      ? path.resolve(argv[1])
      : process.cwd()
    try {
      const result = generateProjectMap(targetDir)
      console.log(pc.green('✔ Berhasil menghasilkan PROJECT_MAP.json'))
      console.log(pc.dim(`  Lokasi: ${result.outputPath}`))
      console.log(pc.dim(`  Statistik: ${result.totalFiles} berkas dipetakan (${result.totalDirectories} direktori).`))
      process.exit(0)
    } catch (err) {
      console.error(pc.red(`Gagal menghasilkan PROJECT_MAP.json: ${err.message}`))
      process.exit(1)
    }
  }

  if (cmd === 'hook' || argv.includes('--hook')) {
    const { installGitHook, runPreCommitHook } = await import('./lib/hook.mjs')
    if (argv.includes('--run')) {
      process.exit(runPreCommitHook())
    }
    try {
      const file = installGitHook(process.cwd())
      console.log(pc.green('✔ Git pre-commit hook berhasil dipasang: ') + pc.dim(file))
      console.log(pc.cyan('Setiap kali Anda menjalankan `git commit`, slop-lint akan otomatis memvalidasi staged files.'))
      process.exit(0)
    } catch (err) {
      console.error(pc.red(`Gagal memasang hook: ${err.message}`))
      process.exit(1)
    }
  }

  if (argv.includes('--version') || argv.includes('-v')) {
    console.log(`slop-ai-indo v${VERSION}`)
    return true
  }

  if (argv.includes('--update')) {
    const { results, pointers } = updateAll()
    if (results.length === 0) {
      console.log(`slop-ai-indo v${VERSION}: tidak ada folder skill terpasang yang ditemukan. Tidak ada yang diperbarui.`)
    } else {
      for (const r of results) {
        const from = r.from ? `slop-ai-indo ${r.from}` : 'versi lama tanpa penanda versi'
        console.log(`${r.path}`)
        console.log(`  ${from} -> slop-ai-indo v${VERSION} (${r.skills.length} skill untuk ${r.agents.join(', ')})`)
      }
      console.log(`\nBerhasil memperbarui ${results.length} folder ke slop-ai-indo v${VERSION}.`)
      if (pointers.length > 0) {
        console.log(`Pointer konteks diperbarui di: ${pointers.map((p) => path.basename(p)).join(', ')}.`)
      }
      console.log('Mulai sesi agen baru agar aturan terkini dimuat.')
    }
    printPluginDoors(detectPluginDoors())
    return true
  }

  return false
}

async function main() {
  const argv = process.argv.slice(2)
  const cmd = argv[0]

  const handled = await dispatchSubcommand(cmd, argv)
  if (handled) return

  if (!process.stdin.isTTY) {
    console.error('slop-ai-indo: Pemasang ini memerlukan terminal interaktif. Jalankan di shell interaktif.')
    process.exit(1)
  }

  await runInitCommand({ argv, extraSkills: EXTRA_SKILLS })
}

const isDirectRun =
  process.argv[1] &&
  fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))

if (isDirectRun) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
