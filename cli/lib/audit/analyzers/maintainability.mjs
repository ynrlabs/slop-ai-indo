export function analyzeMaintainability(ctx) {
  const checks = []
  const findings = []

  // 1. Oversized files (>550 lines)
  let hugeFiles = 0
  let deepNestingFiles = 0

  for (const f of ctx.productionCodeFiles) {
    const content = ctx.readFile(f.rel)
    if (!content) continue
    const lines = content.split(/\r?\n/)

    if (lines.length > 550) {
      hugeFiles++
      if (hugeFiles <= 5) {
        findings.push({
          priority: 'P2',
          title: `File terlalu panjang (${lines.length} baris)`,
          file: f.rel,
          line: 1,
          evidence: `${f.rel} memiliki ${lines.length} baris (>550 baris).`,
          impact: 'Menurunkan keterbacaan, meningkatkan konflik merge, dan membebani konsumsi token AI Agent.',
          recommendation: 'Pecah menjadi modul atau komponen yang lebih kecil dan kohesif berdasarkan tanggung jawab.',
        })
      }
    }

    // 2. Deep indentation heuristic (Arrow Anti-Pattern B-12: >= 16 spaces / 5 tabs with control flow)
    let deepLine = -1
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (/^(?:\t{5,}| {20,})(?:if|for|while|switch|try)\b/.test(line)) {
        deepLine = i + 1
        break
      }
    }
    if (deepLine !== -1) {
      deepNestingFiles++
      if (deepNestingFiles <= 5) {
        findings.push({
          priority: 'P2',
          title: '[B-12] Percabangan bersarang terlalu dalam (Arrow Anti-Pattern)',
          file: f.rel,
          line: deepLine,
          evidence: `Kedalaman indentasi >=5 tingkat terdeteksi pada baris ${deepLine}.`,
          impact: 'Meningkatkan cyclomatic complexity dan risiko bug logika.',
          recommendation: 'Gunakan guard clauses / early return atau ekstrak helper function terpisah.',
        })
      }
    }
  }

  checks.push({ id: 'maint-file-size', title: 'Ukuran berkas terkendali (<=550 baris)', status: hugeFiles === 0 ? 'PASS' : 'WARNING' })
  checks.push({ id: 'maint-nesting', title: 'Kedalaman percabangan terkendali (B-12)', status: deepNestingFiles === 0 ? 'PASS' : 'WARNING' })

  // 3. Dependency lockfile hygiene (only required when manifest actually declares dependencies)
  let needsNpmLock = false
  const rootPkgRaw = ctx.readRootFile('package.json')
  if (rootPkgRaw) {
    try {
      const parsed = JSON.parse(rootPkgRaw)
      const depCount = Object.keys(parsed.dependencies || {}).length + Object.keys(parsed.devDependencies || {}).length
      needsNpmLock = depCount > 0
    } catch {
      needsNpmLock = false
    }
  }
  const hasNpmLock = ctx.hasFile('package-lock.json') || ctx.hasFile('pnpm-lock.yaml') || ctx.hasFile('yarn.lock') || ctx.hasFile('bun.lockb') || ctx.hasFile('bun.lock')
  const needsComposerLock = ctx.hasFile('composer.json')
  const hasComposerLock = ctx.hasFile('composer.lock')
  const needsPubLock = ctx.hasFile('pubspec.yaml')
  const hasPubLock = ctx.hasFile('pubspec.lock')

  const missingLocks = []
  if (needsNpmLock && !hasNpmLock) missingLocks.push('package-lock.json / pnpm-lock.yaml / yarn.lock')
  if (needsComposerLock && !hasComposerLock) missingLocks.push('composer.lock')
  if (needsPubLock && !hasPubLock) missingLocks.push('pubspec.lock')

  if (missingLocks.length > 0) {
    checks.push({ id: 'maint-lockfile', title: 'Lockfile dependensi tersedia untuk build deterministik', status: 'WARNING' })
    findings.push({
      priority: 'P2',
      title: `Lockfile dependensi tidak ditemukan (${missingLocks.join(', ')})`,
      file: null,
      line: null,
      evidence: `Manifest dependensi ada tetapi lockfile belum ditemukan di root.`,
      impact: 'Versi dependensi dapat bergeser antar mesin developer dan lingkungan produksi.',
      recommendation: 'Jalankan instalasi paket dan commit lockfile resmi proyek.',
    })
  } else {
    checks.push({ id: 'maint-lockfile', title: 'Lockfile dependensi tersedia', status: 'PASS' })
  }

  // 4. .gitignore hygiene (.env protection)
  const gitignore = ctx.readRootFile('.gitignore')
  if (gitignore === null) {
    checks.push({ id: 'maint-gitignore', title: 'Keberadaan .gitignore dan proteksi .env', status: 'WARNING' })
    findings.push({
      priority: 'P2',
      title: 'File .gitignore tidak ditemukan di root proyek',
      file: null,
      line: null,
      evidence: 'Tidak ada .gitignore untuk mengecualikan .env, node_modules, vendor, dan artefak build.',
      impact: 'Risiko file sensitif dan direktori dependensi berat ikut ter-commit ke repositori.',
      recommendation: 'Buat .gitignore standar stack yang secara eksplisit mengabaikan .env dan direktori build/dependensi.',
    })
  } else if (!/(?:^|\r?\n)\s*\.env\b/.test(gitignore) && (ctx.hasFile('.env') || ctx.hasFile('.env.example'))) {
    checks.push({ id: 'maint-gitignore', title: 'Proteksi .env di .gitignore', status: 'FAIL' })
    findings.push({
      priority: 'P1',
      title: 'File .env belum terdaftar di dalam .gitignore',
      file: '.gitignore',
      line: 1,
      evidence: 'Proyek menggunakan .env/.env.example tetapi aturan `.env` tidak ditemukan di .gitignore.',
      impact: 'Kredensial lokal atau produksi berisiko tinggi ter-commit ke Git.',
      recommendation: 'Tambahkan `.env` dan `.env.*.local` ke .gitignore segera.',
    })
  } else {
    checks.push({ id: 'maint-gitignore', title: 'Higienitas .gitignore', status: 'PASS' })
  }

  return { id: 'maintainability', applicable: true, checks, findings }
}
