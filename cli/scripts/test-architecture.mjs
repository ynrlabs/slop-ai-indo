import { loadArchitectures, loadStacks, getStackById } from '../lib/knowledge.mjs'
import { recommendArchitectures, renderArchitectureGuideline } from '../lib/architecture.mjs'

let passed = 0
let failed = 0

function assert(condition, message) {
  if (condition) {
    console.log(`ok   ${message}`)
    passed++
  } else {
    console.error(`FAIL ${message}`)
    failed++
  }
}

// 1. All 7 canonical architectures exist
const archs = loadArchitectures()
assert(archs.length === 7, `Terdapat 7 definisi arsitektur (${archs.length})`)
for (const id of ['clean-architecture', 'mvc', 'hmvc', 'ddd', 'feature-first', 'modular-monolith', 'hexagonal']) {
  assert(archs.some((a) => a.id === id), `Definisi arsitektur ${id} tersedia`)
}

// 2. Different stacks do NOT force the same architecture
const laravelMvp = recommendArchitectures({ stackId: 'laravel', scale: 'mvp', domain: 'crud' })
assert(laravelMvp.primary.id === 'mvc', 'Laravel MVP CRUD merekomendasikan MVC + Action/Service')

const laravelEnterprise = recommendArchitectures({ stackId: 'laravel', scale: 'enterprise', domain: 'multi-domain' })
assert(['modular-monolith', 'ddd'].includes(laravelEnterprise.primary.id), `Laravel Enterprise Multi-Domain merekomendasikan Modular Monolith/DDD (${laravelEnterprise.primary.id})`)

const flutterProd = recommendArchitectures({ stackId: 'flutter', scale: 'production', domain: 'workflow' })
assert(flutterProd.primary.id === 'feature-first', 'Flutter Production merekomendasikan Feature-First')
assert(flutterProd.notRecommended.some((n) => n.id === 'hmvc'), 'Flutter menolak HMVC dengan alasan jelas')

const flutterEnterprise = recommendArchitectures({ stackId: 'flutter', scale: 'enterprise', domain: 'offline-first' })
assert(flutterEnterprise.primary.id === 'clean-architecture', 'Flutter Enterprise Offline-First merekomendasikan Clean Architecture')

const ciEnterprise = recommendArchitectures({ stackId: 'codeigniter', scale: 'enterprise', domain: 'multi-domain' })
assert(ciEnterprise.primary.id === 'hmvc', 'CodeIgniter Enterprise Multi-Domain merekomendasikan HMVC')

const nextProd = recommendArchitectures({ stackId: 'nextjs', scale: 'production', domain: 'crud' })
assert(nextProd.primary.id === 'feature-first', 'Next.js Production merekomendasikan Feature-First App Router')

const nodeEnterprise = recommendArchitectures({ stackId: 'nodejs', scale: 'enterprise', domain: 'realtime' })
assert(['hexagonal', 'modular-monolith'].includes(nodeEnterprise.primary.id), `Node.js Enterprise Realtime merekomendasikan Hexagonal/Modular Monolith (${nodeEnterprise.primary.id})`)

// 3. Existing architecture alignment boost
const existingMatch = recommendArchitectures({
  stackId: 'codeigniter',
  scale: 'production',
  domain: 'workflow',
  existingArchitecture: { id: 'hmvc', reason: 'Modules/ detected' },
})
assert(existingMatch.recommendations.some((r) => r.id === 'hmvc' && r.isExistingMatch), 'Penyelarasan dengan arsitektur existing terdeteksi')

// 4. Every stack renders a complete guideline
for (const stack of loadStacks()) {
  const rec = recommendArchitectures({ stackId: stack.id, scale: 'production', domain: 'workflow' })
  assert(rec.primary && rec.primary.folderBlueprint.length > 0, `Stack ${stack.id} memiliki folder blueprint konkret`)
  const md = renderArchitectureGuideline({
    projectName: `demo-${stack.id}`,
    stack: getStackById(stack.id),
    recommendation: rec.primary,
    mode: 'existing',
  })
  assert(md.includes('## 3. Recommended Folder Structure') && md.includes('## 5. Dependency & Boundary Rules'), `Render architecture.md lengkap untuk ${stack.id}`)
}

console.log(`\nHasil Pengujian Architecture Recommendation: ${passed} lolos, ${failed} gagal.`)
if (failed > 0) process.exit(1)
