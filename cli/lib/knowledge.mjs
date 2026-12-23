import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export function knowledgeDir() {
  const bundled = path.join(__dirname, '..', 'knowledge')
  if (fs.existsSync(bundled)) return bundled
  const repo = path.join(__dirname, '..', '..', 'knowledge')
  if (fs.existsSync(repo)) return repo
  throw new Error('Knowledge directory not found. Run sync-skills or reinstall slop-ai-indo.')
}

function readJsonDir(subDir) {
  const dir = path.join(knowledgeDir(), subDir)
  if (!fs.existsSync(dir)) return []
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
}

export function readKnowledgeJson(...segments) {
  const filePath = path.join(knowledgeDir(), ...segments)
  if (!fs.existsSync(filePath)) {
    throw new Error(`Knowledge file not found: ${segments.join('/')}`)
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

const STACK_ORDER = [
  'laravel',
  'flutter',
  'nextjs',
  'react',
  'codeigniter',
  'nodejs',
  'php-native',
  'custom',
]

export function loadStacks() {
  const raw = readJsonDir('stacks')
  return raw.sort((a, b) => {
    const ia = STACK_ORDER.indexOf(a.id)
    const ib = STACK_ORDER.indexOf(b.id)
    const pa = ia === -1 ? 999 : ia
    const pb = ib === -1 ? 999 : ib
    return pa - pb || a.id.localeCompare(b.id)
  })
}

export function getStackById(id) {
  const stacks = loadStacks()
  return stacks.find((s) => s.id === id) ?? stacks.find((s) => s.id === 'custom') ?? null
}

export function loadArchitectures() {
  return readJsonDir('architectures')
}

export function getArchitectureById(id) {
  return loadArchitectures().find((a) => a.id === id) ?? null
}
