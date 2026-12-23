import fs from 'node:fs'
import path from 'node:path'

export const DEFAULT_IGNORE_DIRS = [
  'node_modules',
  'vendor',
  '.git',
  '.svn',
  '.hg',
  '.next',
  '.nuxt',
  'dist',
  'build',
  'out',
  'coverage',
  '.turbo',
  '.output',
  '.svelte-kit',
  'venv',
  '.venv',
  'env',
  '__pycache__',
  '.pytest_cache',
  '.mypy_cache',
  'target',
  'obj',
  '.idea',
  '.vscode',
  '.cache',
  'tmp',
  'temp',
  'system',
]

export const DEFAULT_IGNORE_EXTS = [
  '.pyc',
  '.pyo',
  '.pyd',
  '.class',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.DS_Store',
  'Thumbs.db',
]

function isDotNetBuildBin(parentDir, entries) {
  return entries.some(
    (e) =>
      (e.isDirectory() && e.name === 'obj') ||
      (e.isFile() && /\.(?:csproj|fsproj|vbproj|sln)$/i.test(e.name)),
  )
}

export function scanProjectFiles(dir, baseDir = dir, ignoreDirs = DEFAULT_IGNORE_DIRS) {
  const results = []
  let dirCount = 0

  function scan(currentDir) {
    let entries = []
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true })
    } catch {
      return
    }

    const skipDotNetBin = isDotNetBuildBin(currentDir, entries)

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name)

      if (entry.isDirectory()) {
        if (ignoreDirs.includes(entry.name)) continue
        if (entry.name === 'bin' && skipDotNetBin) continue
        dirCount++
        scan(fullPath)
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (DEFAULT_IGNORE_EXTS.includes(ext) || DEFAULT_IGNORE_EXTS.includes(entry.name)) {
          continue
        }
        const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/')
        results.push(relPath)
      }
    }
  }

  scan(dir)
  results.sort()
  return { files: results, dirCount }
}

export function generateProjectMap(rootDir = process.cwd(), filename = 'PROJECT_MAP.json', options = {}) {
  const resolvedRoot = path.resolve(rootDir)
  const extraIgnores = Array.isArray(options.extraIgnoreDirs) ? options.extraIgnoreDirs : []
  const ignoreDirs = extraIgnores.length > 0
    ? [...new Set([...DEFAULT_IGNORE_DIRS, ...extraIgnores])]
    : DEFAULT_IGNORE_DIRS
  const { files, dirCount } = scanProjectFiles(resolvedRoot, resolvedRoot, ignoreDirs)
  const mapData = {
    generated_at: new Date().toISOString(),
    project_name: path.basename(resolvedRoot),
    stats: {
      total_files: files.length,
      total_directories: dirCount,
    },
    ...(options.projectProfile ? { project_profile: options.projectProfile } : {}),
    ...(options.keyDirs ? { key_dirs: options.keyDirs } : {}),
    files,
  }

  const outputPath = path.join(resolvedRoot, filename)
  fs.writeFileSync(outputPath, JSON.stringify(mapData, null, 2) + '\n', 'utf8')
  return {
    outputPath,
    totalFiles: files.length,
    totalDirectories: dirCount,
  }
}

