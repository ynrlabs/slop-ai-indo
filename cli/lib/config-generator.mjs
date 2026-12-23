import fs from 'node:fs'
import path from 'node:path'
import { getStackById } from './knowledge.mjs'
import { recommendArchitectures, renderArchitectureGuideline, writeArchitectureGuideline } from './architecture.mjs'
import { writeProjectManifest } from './manifest.mjs'
import { generateProjectMap } from './mapper.mjs'
import { CORE, resolveTargets, installSkills, updatePointers } from './install.mjs'

export function renderDevelopmentRules({ projectName, stack, architecture, scale = 'production', prdPath = null }) {
  const lines = [
    `# Development Rules: ${projectName}`,
    '',
    `- **Stack:** ${stack.name} (${stack.category})`,
    `- **Architecture:** ${architecture.name} (\`${architecture.id}\`)`,
    `- **Scale:** ${scale}`,
    ...(prdPath ? [`- **PRD Reference:** \`${prdPath}\``] : []),
    '',
    '## 1. Universal Engineering & Anti-Slop Standards',
    '',
    '- Read `PROJECT_MAP.json` and `.slop/project.json` before exploring files; never run recursive search inside `node_modules/`, `vendor/`, `.git/`, `dist/`, `build/`, or `.next/`.',
    '- Follow `slop-ai-indo.md` (38 rules) and `DESIGN.md` for all UI, copywriting, accessibility, and code quality decisions.',
    '- Validate external inputs at system boundaries and enforce authorization on the server side.',
    '- Never expose secrets, stack traces, or internal DB errors in logs or client responses.',
    '- Never leave empty catch blocks, hardcoded credentials, or unfinished TODO/placeholder stubs.',
    '- Prefer native types over boilerplate DocBlock comments repeating signatures.',
    '',
    `## 2. ${stack.name}-Specific Development Rules`,
    '',
    ...(stack.developmentRules || []).map((r) => `- ${r}`),
    '',
    '## 3. Architecture Compliance Reminder',
    '',
    ...(architecture.dependencyRules || []).map((r) => `- ${r}`),
    '',
    '## 4. Verification Before Handover',
    '',
    '- Run `npx slop-ai-indo lint` and project automated tests before reporting a task complete.',
    '- Refresh `PROJECT_MAP.json` (`npx slop-ai-indo map`) after adding or reorganizing modules.',
    '',
  ]
  return lines.join('\n')
}

export function renderTestingGuidelines({ projectName, stack, architecture, scale = 'production' }) {
  const tg = stack.testingGuidelines || { frameworks: [], commands: [], rules: [] }
  const lines = [
    `# Testing Guidelines: ${projectName}`,
    '',
    `- **Stack:** ${stack.name}`,
    `- **Architecture:** ${architecture.name}`,
    `- **Scale:** ${scale}`,
    `- **Test Frameworks:** ${tg.frameworks.join(', ') || 'Native runner'}`,
    `- **Commands:** \`${tg.commands.join('` | `') || 'configure test command'}\``,
    '',
    '## 1. Mandatory Test Coverage Matrix',
    '',
    '- **Happy Path:** Valid inputs produce exact expected outputs and state transitions.',
    '- **Validation & Boundaries:** Empty, null, malformed, or out-of-range inputs are rejected cleanly.',
    '- **Authorization & Security:** Unauthenticated (401) and unauthorized/cross-tenant (403) calls are blocked.',
    '- **Failure Modes:** External API timeouts, network failures, and DB errors recover gracefully without data corruption.',
    '',
    `## 2. ${stack.name} Testing Practices`,
    '',
    ...(tg.rules || []).map((r) => `- ${r}`),
    '',
    '## 3. Anti-Slop Testing Rules (slop-ai-indo-test)',
    '',
    '- Never write empty assertions (`expect(true).toBe(true)`, `$this->assertTrue(true)`).',
    '- Never mock the unit under test; mock only external I/O boundaries (third-party HTTP, system clock, external queues).',
    '- Keep tests hermetic and deterministic: isolate DB state per test and freeze wall-clock time when testing deadlines.',
    '',
  ]
  return lines.join('\n')
}

function writeRuleFile(filePath, content, overwrite) {
  if (fs.existsSync(filePath) && !overwrite) {
    return { path: filePath, written: false }
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, content, 'utf8')
  return { path: filePath, written: true }
}

export function generateAiConfiguration({
  rootDir = process.cwd(),
  projectName,
  mode = 'existing',
  stackId = 'custom',
  stackVersion = null,
  architectureId = null,
  scale = 'production',
  domain = 'workflow',
  prdPath = null,
  designPreset = null,
  overwriteDesign = false,
  overwriteRules = true,
  overwriteSkills = true,
  skills = null,
  agentIds = ['antigravity'],
  location = 'project',
  preferLegacyAgentDir = false,
  detected = null,
} = {}) {
  const resolvedRoot = path.resolve(rootDir)
  const stack = getStackById(stackId) || getStackById('custom')
  const archRecs = recommendArchitectures({
    stackId: stack.id,
    scale,
    domain,
    existingArchitecture: detected?.existingArchitecture || null,
  })
  const chosenArch =
    (architectureId && archRecs.recommendations.find((r) => r.id === architectureId)) ||
    archRecs.primary

  const effectiveProjectName = projectName || detected?.projectName || path.basename(resolvedRoot)
  const effectiveSkills = Array.isArray(skills) && skills.length > 0
    ? [...new Set([CORE, ...skills])]
    : [...new Set([CORE, ...(stack.defaultSkills || [])])]
  const effectivePreset = designPreset || stack.recommendedDesignPresets?.[0] || 'saas-n8n'
  const effectivePrdPath = prdPath || (fs.existsSync(path.join(resolvedRoot, 'docs', 'PRD.md')) ? 'docs/PRD.md' : null)

  // 1. Write stack-specific rules inside .slop/rules/
  const rulesDir = path.join(resolvedRoot, '.slop', 'rules')
  const devContent = renderDevelopmentRules({
    projectName: effectiveProjectName,
    stack,
    architecture: chosenArch,
    scale,
    prdPath: effectivePrdPath,
  })
  const archContent = renderArchitectureGuideline({
    projectName: effectiveProjectName,
    stack,
    recommendation: chosenArch,
    scale,
    domain,
    mode,
    existingArchitecture: detected?.existingArchitecture || null,
  })
  const testContent = renderTestingGuidelines({
    projectName: effectiveProjectName,
    stack,
    architecture: chosenArch,
    scale,
  })

  const devWritten = writeRuleFile(path.join(rulesDir, 'development.md'), devContent, overwriteRules)
  const archWritten = writeArchitectureGuideline(resolvedRoot, archContent, { overwrite: overwriteRules })
  const testWritten = writeRuleFile(path.join(rulesDir, 'testing.md'), testContent, overwriteRules)

  // 2. Install skills & update pointers (using cwd swap safely so install.mjs operates on resolvedRoot)
  const prevCwd = process.cwd()
  let writtenSkills = []
  let pointers = []
  let targets = []
  try {
    process.chdir(resolvedRoot)
    targets = resolveTargets(location, agentIds, { preferLegacyAgentDir })
    writtenSkills = installSkills({ skills: effectiveSkills, targets, overwrite: overwriteSkills })
    if (location === 'project') {
      pointers = updatePointers({
        targets,
        skills: effectiveSkills,
        designPreset: effectivePreset,
        overwriteDesign,
        projectContext: {
          projectName: effectiveProjectName,
          stackId: stack.id,
          stackName: stack.name,
          architectureId: chosenArch.id,
          architectureName: chosenArch.name,
          scale,
          prdPath: effectivePrdPath,
          auditReportPath: fs.existsSync(path.join(resolvedRoot, 'PROJECT_AUDIT_REPORT.md'))
            ? 'PROJECT_AUDIT_REPORT.md'
            : null,
        },
      })
    }
  } finally {
    process.chdir(prevCwd)
  }

  // 3. Write .slop/project.json manifest
  const manifestRes = writeProjectManifest(resolvedRoot, {
    project: {
      name: effectiveProjectName,
      mode,
      scale,
      domainComplexity: domain,
    },
    stack: {
      id: stack.id,
      name: stack.name,
      category: stack.category,
      version: stackVersion || detected?.primaryStack?.version || null,
      languages: detected?.languages?.length ? detected.languages : stack.languages,
      packageManager: detected?.packageManager || null,
    },
    architecture: {
      id: chosenArch.id,
      name: chosenArch.name,
    },
    artifacts: {
      prd: effectivePrdPath,
      design: 'DESIGN.md',
      projectMap: 'PROJECT_MAP.json',
      rulesDir: '.slop/rules',
    },
    skills: effectiveSkills,
    agents: agentIds,
  })

  // 4. Generate stack-aware PROJECT_MAP.json
  const mapResult = generateProjectMap(resolvedRoot, 'PROJECT_MAP.json', {
    extraIgnoreDirs: stack.extraIgnoreDirs || [],
    projectProfile: {
      stack: stack.id,
      architecture: chosenArch.id,
      scale,
      mode,
    },
    keyDirs: detected?.keyDirs || undefined,
  })

  return {
    manifest: manifestRes.manifest,
    manifestFile: manifestRes.file,
    rules: {
      development: devWritten,
      architecture: archWritten,
      testing: testWritten,
    },
    targets,
    writtenSkills,
    pointers,
    mapResult,
    stack,
    architecture: chosenArch,
    designPreset: effectivePreset,
  }
}
