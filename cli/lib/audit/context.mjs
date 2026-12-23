import fs from 'node:fs'
import path from 'node:path'
import { detectProject } from '../detector.mjs'
import { readProjectManifest } from '../manifest.mjs'
import { getStackById } from '../knowledge.mjs'
import { scanProjectFiles, DEFAULT_IGNORE_DIRS } from '../mapper.mjs'

const TEXT_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.php', '.dart', '.py', '.go', '.rs', '.java', '.kt',
  '.html', '.htm', '.css', '.scss', '.sass', '.less', '.vue', '.svelte',
  '.sql', '.prisma', '.yaml', '.yml', '.json', '.xml', '.md', '.env', '.example', '.gitignore',
])

const CODE_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.php', '.dart', '.py', '.go', '.rs', '.java', '.kt',
  '.html', '.htm', '.css', '.scss', '.vue', '.svelte',
])

const MAX_READ_BYTES = 512 * 1024

export function isTestFilePath(relPath) {
  return (
    /(?:^|\/)(?:tests?|__tests__|specs?|fixtures?)\//i.test(relPath) ||
    /\.(?:test|spec)\.[a-z0-9]+$/i.test(relPath) ||
    /_test\.dart$/i.test(relPath) ||
    /Test\.php$/i.test(relPath) ||
    /(?:^|\/)test-[^/]+\.(?:mjs|js|ts|cjs)$/i.test(relPath)
  )
}

export function isAgentMetaPath(relPath) {
  return /^(?:\.agents|\.agent|\.claude|\.cursor|\.codex|\.opencode|\.cline|\.gemini|\.omp|\.deepseek|\.hermes|\.slop)\//i.test(relPath)
}

function shouldReadText(relPath) {
  const base = path.basename(relPath).toLowerCase()
  if (base === '.env' || base === '.env.example' || base === '.gitignore' || base === 'dockerfile') return true
  const ext = path.extname(base)
  return TEXT_EXTENSIONS.has(ext)
}

export function buildAuditContext(targetDir = process.cwd(), options = {}) {
  const rootDir = path.resolve(targetDir)
  const detected = detectProject(rootDir)
  let manifest = null
  try {
    manifest = readProjectManifest(rootDir)
  } catch {
    manifest = null
  }

  const stackId = options.stackId || manifest?.stack?.id || detected.primaryStack.id
  const stack = getStackById(stackId) || getStackById('custom')
  const architectureId = options.architectureId || manifest?.architecture?.id || detected.existingArchitecture?.id || null

  const ignoreDirs = [...new Set([...DEFAULT_IGNORE_DIRS, ...(stack.extraIgnoreDirs || [])])]
  const { files, dirCount } = scanProjectFiles(rootDir, rootDir, ignoreDirs)

  const fileEntries = []
  const contentCache = new Map()

  for (const rel of files) {
    const fullPath = path.join(rootDir, rel)
    let size = 0
    try {
      size = fs.statSync(fullPath).size
    } catch {
      continue
    }
    const ext = path.extname(rel).toLowerCase()
    fileEntries.push({
      rel,
      fullPath,
      ext,
      size,
      isTest: isTestFilePath(rel),
      isAgentMeta: isAgentMetaPath(rel),
      isCode: CODE_EXTENSIONS.has(ext),
    })
  }

  function readFile(rel) {
    if (contentCache.has(rel)) return contentCache.get(rel)
    const entry = fileEntries.find((f) => f.rel === rel)
    if (!entry || entry.size > MAX_READ_BYTES || !shouldReadText(rel)) {
      contentCache.set(rel, null)
      return null
    }
    try {
      const text = fs.readFileSync(entry.fullPath, 'utf8')
      contentCache.set(rel, text)
      return text
    } catch {
      contentCache.set(rel, null)
      return null
    }
  }

  function readRootFile(rel) {
    const full = path.join(rootDir, rel)
    if (!fs.existsSync(full)) return null
    try {
      const stat = fs.statSync(full)
      if (!stat.isFile() || stat.size > MAX_READ_BYTES) return null
      return fs.readFileSync(full, 'utf8')
    } catch {
      return null
    }
  }

  const productionCodeFiles = fileEntries.filter((f) => f.isCode && !f.isTest && !f.isAgentMeta)
  const testCodeFiles = fileEntries.filter((f) => f.isTest && !f.isAgentMeta)

  return {
    rootDir,
    projectName: manifest?.project?.name || detected.projectName,
    mode: detected.mode,
    detected,
    manifest,
    stack,
    architectureId,
    files: fileEntries,
    dirCount,
    productionCodeFiles,
    testCodeFiles,
    runChecks: Boolean(options.runChecks),
    readFile,
    readRootFile,
    hasFile: (rel) => fs.existsSync(path.join(rootDir, rel)),
  }
}

export function findLineMatches(content, regex, maxMatches = 5) {
  if (!content) return []
  const lines = content.split(/\r?\n/)
  const out = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const m = line.match(regex)
    if (m) {
      out.push({ line: i + 1, snippet: line.trim().slice(0, 140), matched: m[0] })
      if (out.length >= maxMatches) break
    }
  }
  return out
}
