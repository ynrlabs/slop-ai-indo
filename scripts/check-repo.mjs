#!/usr/bin/env node
/**
 * The rules slop-ai-indo applies to other people's repos, applied to this one.
 * Run it before opening a PR:
 *
 *   node scripts/check-repo.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')
// Split on /\r?\n/, not '\n': on a Windows checkout a trailing \r survives and
// every ^...$ regex below silently stops matching.
const lines = (p) => read(p).split(/\r?\n/)

const SKILLS = fs
  .readdirSync(path.join(root, 'skills'), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => `skills/${e.name}/SKILL.md`)

const MANIFESTS = [
  'package.json',
  '.claude-plugin/plugin.json',
  '.claude-plugin/marketplace.json',
  '.codex-plugin/plugin.json',
  '.cursor-plugin/plugin.json',
  '.cursor-plugin/marketplace.json',
  '.kimi-plugin/plugin.json',
  '.agents/plugins/marketplace.json',
  '.opencode-plugin/plugin.json',
  '.opencode-plugin/marketplace.json',
  'plugin.json',
  'cli/package.json',
]

/** R-02's carve-out, encoded so a new em dash in ordinary prose still fails. */
function emDashes() {
  const bad = []
  const files = ['slop-ai-indo.md', 'README.md', 'GUIDE.md', 'ROADMAP.md', 'SECURITY.md', ...SKILLS]

  for (const file of files) {
    let section = ''
    lines(file).forEach((line, i) => {
      const heading = line.match(/^#{2,4}\s+(.*)$/)
      if (heading) section = heading[1]
      if (!/[—–]/.test(line)) return

      const exempt =
        // "#### R-02 — Copywriting" and "### C-1 — Intentionality"
        /^#{2,4}\s+(R-\d{2}|C-\d)\s+—\s/.test(line) ||
        // The rule that defines the ban, and the skill section that teaches it.
        /^(R-02|Em Dashes)\b/.test(section) ||
        // The Part 1 table row that shows the pattern.
        /^\|\s*\*\*Em Dash/.test(line)

      if (!exempt) bad.push(`${file}:${i + 1}: ${line.trim().slice(0, 90)}`)
    })
  }
  return bad
}

/** Every rule from R-01 through R-38 must be defined in Part 2. */
function ruleCoverage() {
  const core = read('slop-ai-indo.md')
  const defined = new Set([...core.matchAll(/^#### (R-\d{2}) —/gm)].map((m) => m[1]))
  const bad = []
  for (let i = 1; i <= 38; i++) {
    const r = `R-${String(i).padStart(2, '0')}`
    if (!defined.has(r)) bad.push(`${r} is missing from Part 2`)
  }
  for (const r of defined) {
    const num = parseInt(r.replace('R-', ''), 10)
    if (isNaN(num) || num < 1 || num > 38) {
      bad.push(`${r} is outside expected R-01..R-38 in Part 2`)
    }
  }
  return bad
}

/** A skill may reference core rules by number. It may not invent one. */
function skillReferences() {
  const defined = new Set([...read('slop-ai-indo.md').matchAll(/^#### (R-\d{2}) —/gm)].map((m) => m[1]))
  const bad = []
  for (const file of SKILLS) {
    for (const r of new Set([...read(file).matchAll(/\bR-\d{2}\b/g)].map((m) => m[0]))) {
      if (!defined.has(r)) bad.push(`${file} cites ${r}, which slop-ai-indo.md does not define`)
    }
  }
  return bad
}

/** The version is hand-written in nine places. They have to agree. */
function versions() {
  // A malformed file is already reported by the manifest check; do not crash here.
  const json = (p) => {
    try {
      return JSON.parse(read(p))
    } catch {
      return null
    }
  }
  const want = json('cli/package.json')?.version
  if (!want) return ['cli/package.json has no readable version']

  const found = [
    // The Cline plugin manifest and, from v3.2.17, the Pi package. Same release.
    ['package.json', json('package.json')?.version],
    ['.claude-plugin/plugin.json', json('.claude-plugin/plugin.json')?.version],
    ['.claude-plugin/marketplace.json', json('.claude-plugin/marketplace.json')?.plugins?.[0]?.version],
    ['.codex-plugin/plugin.json', json('.codex-plugin/plugin.json')?.version],
    ['.cursor-plugin/plugin.json', json('.cursor-plugin/plugin.json')?.version],
    ['.kimi-plugin/plugin.json', json('.kimi-plugin/plugin.json')?.version],
    ['.opencode-plugin/plugin.json', json('.opencode-plugin/plugin.json')?.version],
    ['.opencode-plugin/marketplace.json', json('.opencode-plugin/marketplace.json')?.plugins?.[0]?.version],
    // Stamped into every install, so a stale one makes the installer misreport what is on disk.
    ['skills/slop-ai-indo/VERSION', read('skills/slop-ai-indo/VERSION').trim()],
    ['cli/lib/banner.mjs', read('cli/lib/banner.mjs').match(/installer v(\d+\.\d+\.\d+)/)?.[1]],
    ['skills/slop-ai-indo-human/contrast-mcp.py', read('skills/slop-ai-indo-human/contrast-mcp.py').match(/SERVER_VERSION = "(\d+\.\d+\.\d+)"/)?.[1]],
  ]

  return found
    .filter(([, got]) => got !== want)
    .map(([file, got]) => `${file} says ${got ?? 'nothing'}, cli/package.json says ${want}`)
}

/** A manifest that does not parse takes its whole install path down. */
function manifests() {
  const bad = []
  for (const file of MANIFESTS) {
    try {
      JSON.parse(read(file))
    } catch (err) {
      bad.push(`${file} is not valid JSON: ${err.message}`)
    }
  }
  return bad
}

/** An agent finds a skill by its frontmatter. Without it the folder is inert. */
function frontmatter() {
  const bad = []
  for (const file of SKILLS) {
    const head = read(file).split('---')[1] ?? ''
    // [ \t] not \s: \s spans newlines, so an empty value would match the next key.
    if (!/^name:[ \t]*\S/m.test(head)) bad.push(`${file} has no name in its frontmatter`)
    if (!/^description:[ \t]*\S/m.test(head)) bad.push(`${file} has no description in its frontmatter`)
  }
  return bad
}

/** A new skill has to be registered in all four places below or it cannot install. */
function registration() {
  const names = SKILLS.map((f) => f.split('/')[1])
  const core = 'slop-ai-indo'
  const places = [
    ['rules/slop-ai-indo.md', read('rules/slop-ai-indo.md')],
    ['rules/slop-ai-indo.mdc', read('rules/slop-ai-indo.mdc')],
    ["cli/index.mjs (EXTRA_SKILLS)", read('cli/index.mjs')],
    ['cli/lib/install.mjs (SKILL_LINES)', read('cli/lib/install.mjs')],
  ]

  const bad = []
  for (const name of names) {
    for (const [label, text] of places) {
      // The core is always on, so the picker's optional-extras menu never lists it.
      if (name === core && label.startsWith('cli/index.mjs')) continue
      if (!text.includes(name)) bad.push(`${name} is not registered in ${label}`)
    }
  }
  return bad
}

/** Every rule must sit under a valid tier group in Part 2 (Hard Gate, Purpose-Gate, Quality Locks). */
function tiers() {
  const core = read('slop-ai-indo.md')
  const part2 = (core.split(/## (?:Part 2:|Bagian 2:)/)[1] ?? '').split(/## (?:Part 3:|Bagian 3:)/)[0] ?? ''

  const group = {}
  let current = null
  for (const line of part2.split('\n')) {
    const g = line.match(/^### (?:Group|Kelompok) \d: ([^(]+)/)
    if (g) current = g[1].trim()
    const r = line.match(/^#### (R-\d{2}) —/)
    if (r && current) group[r[1]] = current
  }

  const validTiers = new Set(['Hard Gate', 'Purpose-Gate', 'Quality Locks'])
  const bad = []
  for (let i = 1; i <= 38; i++) {
    const r = `R-${String(i).padStart(2, '0')}`
    const grp = group[r]
    if (!grp) {
      bad.push(`${r} is not assigned to any tier group in Part 2`)
    } else if (!validTiers.has(grp)) {
      bad.push(`${r} is assigned to unknown tier '${grp}'`)
    }
  }
  return bad
}

/** A manifest that points at a file that is gone breaks its install path quietly. */
function manifestPaths() {
  const bad = []
  for (const file of MANIFESTS) {
    let text
    try {
      text = read(file)
    } catch {
      continue
    }
    for (const m of text.matchAll(/"(\.\/[^"]+)"/g)) {
      const target = m[1].replace(/^\.\//, '')
      if (!existsExactly(target)) bad.push(`${file} points at ${m[1]}, which does not exist`)
    }
  }
  return bad
}

/** existsSync misses a case-only rename on macOS; compare the real dir entry. */
const existsExactly = (target) => {
  const full = path.join(root, target)
  const dir = path.dirname(full)
  if (!fs.existsSync(dir)) return false
  return fs.readdirSync(dir).includes(path.basename(full))
}

function docLinks() {
  const bad = []
  for (const file of ['README.md', 'GUIDE.md', 'ROADMAP.md', 'SECURITY.md']) {
    for (const m of read(file).matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1].split('#')[0]
      if (!target || /^(https?:|mailto:)/.test(target)) continue
      if (!existsExactly(target)) bad.push(`${file} links to ${target}, which does not exist`)
    }
  }
  return bad
}

/** The WCAG formula is duplicated, and only contrast-check.py has a selftest. */
function contrastTwins() {
  const check = read('skills/slop-ai-indo-human/contrast-check.py')
  const mcp = read('skills/slop-ai-indo-human/contrast-mcp.py')
  const constants = ['0.03928', '12.92', '1.055', '0.2126', '0.7152', '0.0722', '0.05']

  const bad = []
  for (const c of constants) {
    if (check.includes(c) !== mcp.includes(c)) {
      bad.push(`the WCAG constant ${c} appears in only one of contrast-check.py and contrast-mcp.py`)
    }
  }
  return bad
}

/** Knowledge registry files must be valid JSON and satisfy core invariants. */
function knowledgeRegistry() {
  const bad = []
  const knowledgeRoot = path.join(root, 'knowledge')
  if (!fs.existsSync(knowledgeRoot)) return ['knowledge/ directory is missing']

  const checkDirJson = (subDir, expectedIds) => {
    const dir = path.join(knowledgeRoot, subDir)
    if (!fs.existsSync(dir)) {
      bad.push(`knowledge/${subDir} is missing`)
      return
    }
    const found = new Set()
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
        if (parsed.id) found.add(parsed.id)
      } catch (err) {
        bad.push(`knowledge/${subDir}/${file} is not valid JSON: ${err.message}`)
      }
    }
    for (const id of expectedIds) {
      if (!found.has(id)) bad.push(`knowledge/${subDir} is missing required entry '${id}'`)
    }
  }

  checkDirJson('stacks', ['laravel', 'flutter', 'nextjs', 'react', 'codeigniter', 'nodejs', 'php-native', 'custom'])
  checkDirJson('architectures', ['clean-architecture', 'mvc', 'hmvc', 'ddd', 'feature-first', 'modular-monolith', 'hexagonal'])

  try {
    const prdSchema = JSON.parse(read('knowledge/prd/schema.json'))
    if (!Array.isArray(prdSchema.requiredSections) || prdSchema.requiredSections.length < 13) {
      bad.push('knowledge/prd/schema.json must define at least 13 required sections')
    }
  } catch (err) {
    bad.push(`knowledge/prd/schema.json invalid: ${err.message}`)
  }

  try {
    const rubric = JSON.parse(read('knowledge/audit/rubric.json'))
    const weightSum = (rubric.categories || []).reduce((acc, c) => acc + Number(c.weight || 0), 0)
    if ((rubric.categories || []).length < 9) bad.push('knowledge/audit/rubric.json must define at least 9 categories')
    if (weightSum !== 100) bad.push(`knowledge/audit/rubric.json category weights sum to ${weightSum}, expected 100`)
  } catch (err) {
    bad.push(`knowledge/audit/rubric.json invalid: ${err.message}`)
  }

  return bad
}

const CHECKS = [
  // Manifests first: the later checks read them as data.
  ['every manifest is valid JSON', manifests],
  ['no em dash outside the R-02 carve-out', emDashes],
  ['all 38 rules are defined in Part 2', ruleCoverage],
  ['skills cite only rules that exist', skillReferences],
  ['the version agrees everywhere', versions],
  ['every skill has usable frontmatter', frontmatter],
  ['every skill is registered everywhere', registration],
  ['each rule sits in a valid tier group', tiers],
  ['every manifest path resolves', manifestPaths],
  ['every doc link resolves', docLinks],
  ['both contrast implementations use the same formula', contrastTwins],
  ['knowledge registry schemas and invariants are valid', knowledgeRegistry],
]

let failed = 0
for (const [label, run] of CHECKS) {
  const problems = run()
  if (problems.length === 0) {
    console.log(`ok   ${label}`)
    continue
  }
  failed += 1
  console.log(`FAIL ${label}`)
  for (const p of problems) console.log(`       ${p}`)
}

if (failed > 0) {
  console.error(`\n${failed} of ${CHECKS.length} checks failed`)
  process.exit(1)
}
console.log(`\nall ${CHECKS.length} checks passed`)
