import fs from 'node:fs'
import path from 'node:path'
import { loadStacks } from './knowledge.mjs'
import { scanProjectFiles } from './mapper.mjs'

function safeReadJson(filePath) {
  if (!fs.existsSync(filePath)) return null
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

function safeReadText(filePath) {
  if (!fs.existsSync(filePath)) return null
  try {
    return fs.readFileSync(filePath, 'utf8')
  } catch {
    return null
  }
}

function parsePubspecDeps(text) {
  if (!text) return {}
  const deps = {}
  const lines = text.split(/\r?\n/)
  let inDeps = false
  let indentLevel = 0

  for (const rawLine of lines) {
    if (/^\s*#/.test(rawLine) || rawLine.trim() === '') continue
    const topMatch = /^(dependencies|dev_dependencies)\s*:\s*$/.exec(rawLine)
    if (topMatch) {
      inDeps = true
      indentLevel = 0
      continue
    }
    if (/^[a-zA-Z0-9_-]+\s*:/.test(rawLine)) {
      inDeps = false
      continue
    }
    if (inDeps) {
      const m = /^(\s{2,})([a-zA-Z0-9_-]+)\s*:\s*(.*)$/.exec(rawLine)
      if (m) {
        const spaces = m[1].length
        if (indentLevel === 0) indentLevel = spaces
        if (spaces === indentLevel) {
          deps[m[2]] = (m[3] || '').trim() || 'sdk'
        }
      }
    }
  }
  return deps
}

function detectPackageManager(rootDir, pkgJson, composerJson, pubspecText) {
  if (pubspecText) return 'pub'
  if (fs.existsSync(path.join(rootDir, 'pnpm-lock.yaml'))) return 'pnpm'
  if (fs.existsSync(path.join(rootDir, 'yarn.lock'))) return 'yarn'
  if (fs.existsSync(path.join(rootDir, 'bun.lockb')) || fs.existsSync(path.join(rootDir, 'bun.lock'))) return 'bun'
  if (fs.existsSync(path.join(rootDir, 'package-lock.json')) || pkgJson) return 'npm'
  if (fs.existsSync(path.join(rootDir, 'composer.lock')) || composerJson) return 'composer'
  return null
}

function detectDatabaseSignals(rootDir, files, npmDeps, composerDeps, pubspecDeps) {
  const signals = []
  const checkDep = (deps, name, label) => {
    if (deps && Object.prototype.hasOwnProperty.call(deps, name)) signals.push(label)
  }

  checkDep(composerDeps, 'laravel/framework', 'eloquent')
  checkDep(composerDeps, 'doctrine/orm', 'doctrine')
  checkDep(composerDeps, 'codeigniter4/framework', 'codeigniter-db')
  checkDep(npmDeps, 'prisma', 'prisma')
  checkDep(npmDeps, '@prisma/client', 'prisma')
  checkDep(npmDeps, 'drizzle-orm', 'drizzle')
  checkDep(npmDeps, 'typeorm', 'typeorm')
  checkDep(npmDeps, 'sequelize', 'sequelize')
  checkDep(npmDeps, 'mongoose', 'mongoose')
  checkDep(npmDeps, 'pg', 'postgresql')
  checkDep(npmDeps, 'mysql2', 'mysql')
  checkDep(npmDeps, 'better-sqlite3', 'sqlite')
  checkDep(npmDeps, 'knex', 'knex')
  checkDep(pubspecDeps, 'sqflite', 'sqflite')
  checkDep(pubspecDeps, 'drift', 'drift')
  checkDep(pubspecDeps, 'isar', 'isar')
  checkDep(pubspecDeps, 'hive', 'hive')

  const hasMigrations = files.some((f) => /(?:^|\/)(?:migrations|prisma\/schema\.prisma|database\/schema)/i.test(f))
  if (hasMigrations) signals.push('migrations-dir')

  const hasSqlFiles = files.some((f) => f.toLowerCase().endsWith('.sql'))
  if (hasSqlFiles) signals.push('sql-files')

  const envExample = safeReadText(path.join(rootDir, '.env.example')) || safeReadText(path.join(rootDir, '.env'))
  if (envExample && /\b(?:DB_CONNECTION|DATABASE_URL|DB_HOST)\s*=/i.test(envExample)) {
    signals.push('env-db-config')
  }

  const unique = [...new Set(signals)]
  return {
    detected: unique.length > 0,
    signals: unique,
  }
}

function detectTestSignals(rootDir, files, npmDeps, composerDeps, pubspecDeps) {
  const runners = []
  if (composerDeps?.['pestphp/pest']) runners.push('pest')
  if (composerDeps?.['phpunit/phpunit'] || fs.existsSync(path.join(rootDir, 'phpunit.xml'))) runners.push('phpunit')
  if (pubspecDeps?.flutter_test) runners.push('flutter_test')
  if (npmDeps?.vitest) runners.push('vitest')
  if (npmDeps?.jest) runners.push('jest')
  if (npmDeps?.['@playwright/test'] || npmDeps?.playwright) runners.push('playwright')
  if (npmDeps?.cypress) runners.push('cypress')

  const testFiles = files.filter((f) =>
    /(?:^|\/)(?:tests?|__tests__|spec)\//i.test(f) ||
    /\.(?:test|spec)\.[a-z0-9]+$/i.test(f) ||
    /_test\.dart$/i.test(f) ||
    /Test\.php$/i.test(f),
  )

  return {
    hasTests: testFiles.length > 0,
    testFileCount: testFiles.length,
    runners: [...new Set(runners)],
    sampleTestFiles: testFiles.slice(0, 10),
  }
}

function detectExistingArchitecture(files) {
  const hasDir = (pattern) => files.some((f) => pattern.test(f))

  if (hasDir(/(?:^|\/)domain\//i) && hasDir(/(?:^|\/)application\//i) && hasDir(/(?:^|\/)infrastructure\//i)) {
    return { id: 'clean-architecture', confidence: 80, reason: 'Ditemukan pemisahan direktori domain/, application/, dan infrastructure/.' }
  }
  if (hasDir(/(?:^|\/)core\/ports\//i) || (hasDir(/(?:^|\/)ports\//i) && hasDir(/(?:^|\/)adapters\//i))) {
    return { id: 'hexagonal', confidence: 80, reason: 'Ditemukan struktur ports/ dan adapters/.' }
  }
  if (hasDir(/(?:^|\/)modules\/[^/]+\/(?:controllers|models|views)\//i)) {
    return { id: 'hmvc', confidence: 75, reason: 'Ditemukan struktur Modules/<Modul>/{Controllers,Models,Views}.' }
  }
  if (hasDir(/(?:^|\/)modules\/[^/]+\//i)) {
    return { id: 'modular-monolith', confidence: 70, reason: 'Ditemukan direktori modules/<domain>/.' }
  }
  if (hasDir(/(?:^|\/)features\/[^/]+\//i)) {
    return { id: 'feature-first', confidence: 80, reason: 'Ditemukan pengelompokan direktori features/<feature>/.' }
  }
  if (hasDir(/(?:^|\/)app\/http\/controllers\//i) || hasDir(/(?:^|\/)controllers\//i)) {
    return { id: 'mvc', confidence: 70, reason: 'Ditemukan struktur Controllers/ klasik (MVC).' }
  }
  return null
}

function detectExistingAiArtifacts(rootDir) {
  const check = (rel) => fs.existsSync(path.join(rootDir, rel))
  const prdPath = check('docs/PRD.md')
    ? 'docs/PRD.md'
    : check('PRD.md')
      ? 'PRD.md'
      : null

  return {
    agentsMd: check('AGENTS.md'),
    claudeMd: check('CLAUDE.md'),
    geminiMd: check('GEMINI.md'),
    designMd: check('DESIGN.md'),
    prdPath,
    projectMap: check('PROJECT_MAP.json'),
    slopManifest: check(path.join('.slop', 'project.json')),
    auditReport: check('PROJECT_AUDIT_REPORT.md')
      ? 'PROJECT_AUDIT_REPORT.md'
      : check('docs/PROJECT_AUDIT_REPORT.md')
        ? 'docs/PROJECT_AUDIT_REPORT.md'
        : null,
    skillsDirs: ['.agents/skills', '.agent/skills', '.claude/skills', '.cursor/skills', '.codex/skills']
      .filter((d) => check(d)),
  }
}

function detectLanguages(files) {
  const extMap = {
    '.php': 'php',
    '.dart': 'dart',
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.js': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.jsx': 'javascript',
    '.py': 'python',
    '.go': 'go',
    '.rs': 'rust',
    '.java': 'java',
    '.kt': 'kotlin',
    '.cs': 'csharp',
    '.vue': 'vue',
    '.svelte': 'svelte',
  }
  const counts = new Map()
  for (const f of files) {
    const ext = path.extname(f).toLowerCase()
    const lang = extMap[ext]
    if (lang) counts.set(lang, (counts.get(lang) || 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([lang]) => lang)
}

function isProjectEmptyOrNew(files) {
  const nonMeta = files.filter((f) => {
    const lower = f.toLowerCase()
    if (lower.startsWith('.')) return false
    if (['readme.md', 'license', 'license.md', 'project_map.json', 'agents.md', 'claude.md', 'gemini.md', 'design.md'].includes(lower)) {
      return false
    }
    return true
  })
  return nonMeta.length === 0
}

export function detectProject(targetDir = process.cwd()) {
  const rootDir = path.resolve(targetDir)
  if (!fs.existsSync(rootDir)) {
    throw new Error(`Target directory not found: ${rootDir}`)
  }

  const { files, dirCount } = scanProjectFiles(rootDir, rootDir)
  const pkgJson = safeReadJson(path.join(rootDir, 'package.json'))
  const composerJson = safeReadJson(path.join(rootDir, 'composer.json'))
  const pubspecText = safeReadText(path.join(rootDir, 'pubspec.yaml'))

  const npmDeps = {
    ...(pkgJson?.dependencies || {}),
    ...(pkgJson?.devDependencies || {}),
  }
  const composerDeps = {
    ...(composerJson?.require || {}),
    ...(composerJson?.['require-dev'] || {}),
  }
  const pubspecDeps = parsePubspecDeps(pubspecText)

  const stacks = loadStacks()
  const candidates = []

  for (const stack of stacks) {
    if (stack.id === 'custom') continue
    const det = stack.detectors || {}

    if ((det.excludeIfNpmPackages || []).some((p) => Object.prototype.hasOwnProperty.call(npmDeps, p))) {
      continue
    }
    if ((det.excludeIfComposerPackages || []).some((p) => Object.prototype.hasOwnProperty.call(composerDeps, p))) {
      continue
    }
    if ((det.excludeIfFiles || []).some((rel) => fs.existsSync(path.join(rootDir, rel)))) {
      continue
    }

    let score = 0
    const signals = []
    let version = null

    for (const f of det.files || []) {
      if (fs.existsSync(path.join(rootDir, f.path))) {
        score += f.weight
        signals.push(`file:${f.path}`)
      }
    }

    for (const d of det.dirs || []) {
      const full = path.join(rootDir, d.path)
      if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
        score += d.weight
        signals.push(`dir:${d.path}`)
      }
    }

    for (const p of det.composerPackages || []) {
      if (Object.prototype.hasOwnProperty.call(composerDeps, p.name)) {
        score += p.weight
        signals.push(`composer:${p.name}`)
        if (p.isVersionSource && !version) version = composerDeps[p.name]
      }
    }

    for (const p of det.npmPackages || []) {
      if (Object.prototype.hasOwnProperty.call(npmDeps, p.name)) {
        score += p.weight
        signals.push(`npm:${p.name}`)
        if (p.isVersionSource && !version) version = npmDeps[p.name]
      }
    }

    for (const p of det.pubspecPackages || []) {
      if (Object.prototype.hasOwnProperty.call(pubspecDeps, p.name)) {
        score += p.weight
        signals.push(`pubspec:${p.name}`)
        if (p.isVersionSource && !version) {
          const sdkMatch = pubspecText?.match(/sdk\s*:\s*["']?([^"'\r\n]+)["']?/)
          version = sdkMatch ? `dart ${sdkMatch[1].trim()}` : pubspecDeps[p.name]
        }
      }
    }

    // Extra PHP native signal: root/src/public/app .php files present when no PHP framework matched
    if (stack.id === 'php-native' && score === 0) {
      const appPhpFiles = files.filter(
        (f) =>
          f.toLowerCase().endsWith('.php') &&
          !/^(?:templates|examples|fixtures|docs|cli\/templates)\//i.test(f),
      )
      if (appPhpFiles.length > 0) {
        score += 35
        signals.push(`php-files:${appPhpFiles.length}`)
      }
    }

    if (score >= 25) {
      candidates.push({
        id: stack.id,
        name: stack.name,
        category: stack.category,
        confidence: Math.min(100, score),
        version,
        signals,
      })
    }
  }

  candidates.sort((a, b) => b.confidence - a.confidence || a.id.localeCompare(b.id))

  const mode = isProjectEmptyOrNew(files) ? 'new' : 'existing'
  const primaryStack = candidates[0] || {
    id: 'custom',
    name: 'Custom Project',
    category: 'custom',
    confidence: mode === 'new' ? 0 : 20,
    version: null,
    signals: [],
  }

  const keyDirs = [...new Set(
    files
      .filter((f) => f.includes('/'))
      .map((f) => f.split('/')[0])
      .filter((d) => !d.startsWith('.')),
  )].sort()

  return {
    rootDir,
    projectName: path.basename(rootDir),
    mode,
    stats: {
      totalFiles: files.length,
      totalDirectories: dirCount,
    },
    primaryStack,
    candidates,
    languages: detectLanguages(files),
    packageManager: detectPackageManager(rootDir, pkgJson, composerJson, pubspecText),
    database: detectDatabaseSignals(rootDir, files, npmDeps, composerDeps, pubspecDeps),
    testing: detectTestSignals(rootDir, files, npmDeps, composerDeps, pubspecDeps),
    existingArchitecture: detectExistingArchitecture(files),
    existingAiArtifacts: detectExistingAiArtifacts(rootDir),
    keyDirs,
  }
}
