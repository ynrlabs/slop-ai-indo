import fs from 'node:fs'
import path from 'node:path'
import { VERSION } from './install.mjs'

export const MANIFEST_REL_PATH = path.join('.slop', 'project.json')

export function manifestPath(rootDir = process.cwd()) {
  return path.join(path.resolve(rootDir), MANIFEST_REL_PATH)
}

export function readProjectManifest(rootDir = process.cwd()) {
  const file = manifestPath(rootDir)
  if (!fs.existsSync(file)) return null
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (err) {
    throw new Error(`Invalid .slop/project.json: ${err.message}`)
  }
}

function mergeObjects(base, patch) {
  if (!base || typeof base !== 'object' || Array.isArray(base)) return patch
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return patch
  const out = { ...base }
  for (const [key, val] of Object.entries(patch)) {
    if (val === undefined) continue
    if (val && typeof val === 'object' && !Array.isArray(val) && base[key] && typeof base[key] === 'object' && !Array.isArray(base[key])) {
      out[key] = mergeObjects(base[key], val)
    } else {
      out[key] = val
    }
  }
  return out
}

export function writeProjectManifest(rootDir = process.cwd(), patch = {}) {
  const resolvedRoot = path.resolve(rootDir)
  const file = manifestPath(resolvedRoot)
  let existing = {}
  if (fs.existsSync(file)) {
    try {
      existing = JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch {
      existing = {}
    }
  }

  const merged = mergeObjects(existing, {
    schemaVersion: 1,
    toolkitVersion: VERSION,
    updatedAt: new Date().toISOString(),
    ...patch,
  })

  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(merged, null, 2) + '\n', 'utf8')
  return { file, manifest: merged }
}
