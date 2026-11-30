import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const cliRoot = path.join(__dirname, '..')
const repoRoot = path.join(cliRoot, '..')

const version = JSON.parse(
  fs.readFileSync(path.join(cliRoot, 'package.json'), 'utf8'),
).version

const jsonManifests = [
  'package.json',
  '.claude-plugin/plugin.json',
  '.claude-plugin/marketplace.json',
  '.codex-plugin/plugin.json',
  '.cursor-plugin/plugin.json',
  '.kimi-plugin/plugin.json',
  '.opencode-plugin/plugin.json',
  '.opencode-plugin/marketplace.json',
]

function replaceVersion(relPath, pattern, replacement) {
  const fullPath = path.join(repoRoot, relPath)
  if (!fs.existsSync(fullPath)) return
  const before = fs.readFileSync(fullPath, 'utf8')
  const after = before.replace(pattern, replacement)
  if (after !== before) {
    fs.writeFileSync(fullPath, after)
    console.log(`Updated ${relPath} -> ${version}`)
  }
}

for (const rel of jsonManifests) {
  replaceVersion(rel, /"version":\s*"[^"]+"/, `"version": "${version}"`)
}

replaceVersion(
  'cli/lib/banner.mjs',
  /installer v[0-9]+\.[0-9]+\.[0-9]+(?:-[^)'"]+)?/,
  `installer v${version}`,
)

replaceVersion(
  'skills/slop-ai-indo-human/contrast-mcp.py',
  /SERVER_VERSION\s*=\s*"[^"]+"/,
  `SERVER_VERSION = "${version}"`,
)
