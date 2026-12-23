import fs from 'node:fs'
import path from 'node:path'
import { getStackById, getArchitectureById, loadArchitectures } from './knowledge.mjs'

export const PROJECT_SCALES = [
  { value: 'mvp', label: 'MVP / Small', hint: 'Tim 1-2 orang, fokus kecepatan validasi & kesederhanaan' },
  { value: 'production', label: 'Production / Medium', hint: 'Aplikasi bisnis aktif, multi-role, integrasi API, tim 2-6 orang' },
  { value: 'enterprise', label: 'Enterprise / Complex', hint: 'Multi-domain/multi-tenant, high compliance, tim >5 orang' },
]

export const DOMAIN_COMPLEXITIES = [
  { value: 'crud', label: 'CRUD & Standard App', hint: 'Manajemen data, form, laporan standar' },
  { value: 'workflow', label: 'Business Workflow & Integration', hint: 'Alur persetujuan, transaksi, webhook, API pihak ketiga' },
  { value: 'multi-domain', label: 'Multi-Domain / Complex Rules', hint: 'Banyak sub-sistem bisnis dengan aturan domain ketat' },
  { value: 'offline-first', label: 'Offline-First / Local Sync', hint: 'Aplikasi mobile/desktop dengan sinkronisasi lokal & remote' },
  { value: 'realtime', label: 'Realtime / Event-Driven', hint: 'WebSocket, streaming, worker/queue intensif' },
]

export function recommendArchitectures({
  stackId = 'custom',
  scale = 'production',
  domain = 'workflow',
  existingArchitecture = null,
} = {}) {
  const stack = getStackById(stackId)
  if (!stack) {
    throw new Error(`Unknown stack id: ${stackId}`)
  }

  const allArchMap = new Map(loadArchitectures().map((a) => [a.id, a]))
  const existingId = typeof existingArchitecture === 'string'
    ? existingArchitecture
    : existingArchitecture?.id ?? null

  const scored = (stack.recommendedArchitectures || []).map((rec) => {
    const base = allArchMap.get(rec.id) || getArchitectureById(rec.id) || {
      id: rec.id,
      name: rec.label || rec.id,
      summary: rec.reason,
      bestFor: [],
      avoidWhen: [],
      corePrinciples: [],
      layerDiagram: '',
      migrationTips: '',
    }

    let fitScore = Math.max(20, 60 - (rec.priority - 1) * 12)
    const matchReasons = []

    if ((rec.scales || []).includes(scale)) {
      fitScore += 22
      matchReasons.push(`Cocok untuk skala ${scale}`)
    }
    if ((rec.domains || []).includes(domain)) {
      fitScore += 18
      matchReasons.push(`Mendukung kompleksitas domain ${domain}`)
    }
    if (existingId && existingId === rec.id) {
      fitScore += 15
      matchReasons.push('Selaras dengan pola direktori yang sudah berjalan (minim risiko migrasi)')
    }

    return {
      id: rec.id,
      name: rec.label || base.name,
      canonicalName: base.name,
      fitScore: Math.min(100, fitScore),
      priority: rec.priority,
      isExistingMatch: existingId === rec.id,
      summary: base.summary,
      reason: rec.reason,
      matchReasons,
      tradeoffs: rec.tradeoffs,
      layerDiagram: base.layerDiagram,
      corePrinciples: base.corePrinciples || [],
      folderBlueprint: rec.folderBlueprint || [],
      dependencyRules: rec.dependencyRules || [],
      antiPatterns: rec.antiPatterns || [],
      bestFor: base.bestFor || [],
      avoidWhen: base.avoidWhen || [],
      migrationTips: base.migrationTips || '',
    }
  })

  scored.sort((a, b) => b.fitScore - a.fitScore || a.priority - b.priority)

  return {
    stack: { id: stack.id, name: stack.name, category: stack.category },
    criteria: { scale, domain, existingArchitecture: existingId },
    primary: scored[0] || null,
    recommendations: scored,
    notRecommended: stack.notRecommendedArchitectures || [],
  }
}

export function renderArchitectureGuideline({
  projectName,
  stack,
  recommendation,
  scale = 'production',
  domain = 'workflow',
  mode = 'new',
  existingArchitecture = null,
}) {
  const lines = [
    `# Architecture Guidelines: ${projectName}`,
    '',
    `- **Technology Stack:** ${stack.name}`,
    `- **Selected Architecture:** ${recommendation.name} (\`${recommendation.id}\`)`,
    `- **Project Scale / Domain:** ${scale} / ${domain}`,
    `- **Project Mode:** ${mode === 'existing' ? 'Existing Codebase (Incremental Evolution)' : 'New Project'}`,
    '',
    '## 1. Rationale & Trade-offs',
    '',
    `- **Why this architecture:** ${recommendation.reason}`,
    `- **Trade-offs:** ${recommendation.tradeoffs}`,
  ]

  if (recommendation.layerDiagram) {
    lines.push('', '## 2. Layer Flow', '', '```text', recommendation.layerDiagram, '```')
  }

  lines.push('', '## 3. Recommended Folder Structure', '', '```text', ...recommendation.folderBlueprint, '```')

  if (recommendation.corePrinciples?.length) {
    lines.push('', '## 4. Core Architectural Principles', '')
    for (const p of recommendation.corePrinciples) lines.push(`- ${p}`)
  }

  if (recommendation.dependencyRules?.length) {
    lines.push('', '## 5. Dependency & Boundary Rules (Mandatory)', '')
    for (const r of recommendation.dependencyRules) lines.push(`- ${r}`)
  }

  if (recommendation.antiPatterns?.length) {
    lines.push('', '## 6. Forbidden Anti-Patterns', '')
    for (const ap of recommendation.antiPatterns) lines.push(`- ${ap}`)
  }

  if (mode === 'existing') {
    lines.push('', '## 7. Incremental Evolution Strategy (Existing Project)', '')
    if (existingArchitecture?.reason) {
      lines.push(`- **Detected Existing Pattern:** \`${existingArchitecture.id}\` (${existingArchitecture.reason})`)
    }
    if (recommendation.migrationTips) {
      lines.push(`- **Adoption Rule:** ${recommendation.migrationTips}`)
    }
    lines.push('- Apply this architecture to all new modules first; refactor legacy modules incrementally when touched.')
  }

  lines.push('')
  return lines.join('\n')
}

export function writeArchitectureGuideline(rootDir, content, { overwrite = true } = {}) {
  const target = path.join(path.resolve(rootDir), '.slop', 'rules', 'architecture.md')
  if (fs.existsSync(target) && !overwrite) {
    return { path: target, written: false }
  }
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content, 'utf8')
  return { path: target, written: true }
}
