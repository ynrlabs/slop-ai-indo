import fs from 'node:fs'
import path from 'node:path'
import { getStackById, readKnowledgeJson } from './knowledge.mjs'
import { recommendArchitectures } from './architecture.mjs'
import { lintContent } from './linter.mjs'

function parseCsvList(input, fallback) {
  if (Array.isArray(input) && input.length > 0) {
    return input.map((s) => String(s).trim()).filter(Boolean)
  }
  if (typeof input === 'string' && input.trim()) {
    return input.split(',').map((s) => s.trim()).filter(Boolean)
  }
  return fallback
}

function buildSecurityBullets(stackId, scale) {
  const base = [
    'Server-side authentication and role-based authorization enforced on every protected action.',
    'Strict input validation at system boundaries (reject invalid payloads with HTTP 400/422).',
    'Secrets, API keys, and database credentials stored exclusively in environment variables or secret manager (never committed).',
    'Structured error responses without exposing stack traces, SQL errors, or internal paths to end users.',
  ]

  const stackSpecific = {
    laravel: [
      'Explicit $fillable on all Eloquent models (protected $guarded = [] forbidden); use FormRequest::validated().',
      'CSRF token validation on stateful web routes, Sanctum/Passport token scoping on APIs, and parameterized Eloquent queries.',
    ],
    flutter: [
      'Store auth tokens and sensitive state in flutter_secure_storage, never plaintext SharedPreferences.',
      'Enforce HTTPS/TLS for all production API calls, disable debug banners/endpoints in release builds, and strip sensitive logs.',
    ],
    nextjs: [
      'Never expose secrets in NEXT_PUBLIC_* variables; isolate database access behind server-only boundaries.',
      'Validate every Server Action and Route Handler payload with Zod and verify session/permissions before mutation.',
    ],
    react: [
      'Prevent XSS by avoiding dangerouslySetInnerHTML without strict DOMPurify sanitization.',
      'Keep secrets out of client bundles (VITE_* / REACT_APP_*) and handle 401/403 session expiration gracefully.',
    ],
    codeigniter: [
      'Enforce $protectFields = true with explicit $allowedFields on all Models and escape all views with esc().',
      'Enable global CSRF filter and use Query Builder / bound parameters exclusively.',
    ],
    nodejs: [
      'Validate process.env on startup, enforce rate limiting and CORS allowlist, and use parameterized queries/ORM.',
      'Redact passwords, tokens, and PII from structured server logs.',
    ],
    'php-native': [
      'Use PDO prepared statements (ATTR_EMULATE_PREPARES => false), password_hash/password_verify, and HttpOnly+Secure+SameSite cookies.',
      'Keep .env, config/, and src/ outside public/ web root and escape HTML outputs with htmlspecialchars().',
    ],
  }

  const enterpriseExtras = scale === 'enterprise'
    ? [
        'Immutable audit log for privileged mutations (actor, timestamp, entity, diff, request ID).',
        'Tenant data isolation verified at query and authorization layers (zero cross-tenant read/write).',
        'Dependency vulnerability scanning in CI and documented threat model per trust boundary.',
      ]
    : []

  return [...base, ...(stackSpecific[stackId] || []), ...enterpriseExtras]
}

function buildNfrRows(scale, stackCategory) {
  const rows = [
    '| Performance | API p95 latency / interaksi UI utama | `[TARGET TO DEFINE, mis. <300ms API / <16ms frame]` |',
    '| Reliability | Error handling eksplisit (empty, loading, error state) | 100% tampilan data menangani 3 state wajib |',
    '| Accessibility | WCAG 2.1 AA contrast & keyboard navigation | Kontras >=4.5:1 (normal), >=3:1 (large), focus-visible aktif |',
  ]

  if (stackCategory === 'mobile') {
    rows.push('| Compatibility | Android/iOS OS & ukuran layar | Mendukung layar kecil hingga tablet, SafeArea, dan kondisi offline/slow network |')
  } else {
    rows.push('| Responsiveness | Mobile, tablet, dan desktop | Nol horizontal overflow, target sentuh minimum 44px |')
  }

  if (scale === 'production' || scale === 'enterprise') {
    rows.push('| Observability | Logging terstruktur & health check | Log error terpusat tanpa kebocoran data sensitif |')
  }
  if (scale === 'enterprise') {
    rows.push('| Availability & Recovery | Backup, migrasi reversible, dan rollback plan | RPO/RTO terdokumentasi dan diuji di staging |')
    rows.push('| Compliance | Retensi data, penghapusan akun, dan audit trail | Sesuai regulasi domain proyek (`[NEEDS INPUT]`) |')
  }

  return rows
}

export function generatePrd({
  projectName = 'my-project',
  summary = '',
  scale = 'production',
  domain = 'workflow',
  stackId = 'custom',
  architectureId = null,
  targetUsers = [],
  roles = [],
  features = [],
  hasDatabase = null,
  needsApi = null,
  detected = null,
} = {}) {
  const prdSchema = readKnowledgeJson('prd', 'schema.json')
  const scaleMeta = prdSchema.scales[scale] || prdSchema.scales.production
  const stack = getStackById(stackId) || getStackById('custom')
  const archResult = recommendArchitectures({
    stackId: stack.id,
    scale,
    domain,
    existingArchitecture: detected?.existingArchitecture || null,
  })
  const chosenArch =
    (architectureId && archResult.recommendations.find((r) => r.id === architectureId)) ||
    archResult.primary

  const effectiveHasDb = hasDatabase !== null
    ? Boolean(hasDatabase)
    : Boolean(detected?.database?.detected || stack.hasDatabaseDefault)

  const effectiveNeedsApi = needsApi !== null
    ? Boolean(needsApi)
    : stack.category !== 'custom'

  const userList = parseCsvList(targetUsers, ['Pengguna Akhir (End User)', 'Administrator Sistem'])
  const roleList = parseCsvList(roles, ['Admin', 'User'])
  const featureList = parseCsvList(features, [
    'Autentikasi & manajemen sesi pengguna',
    'Manajemen data inti (CRUD tervalidasi)',
    'Dashboard ringkasan operasional',
  ])

  const today = new Date().toISOString().slice(0, 10)
  const overviewText = summary.trim()
    ? summary.trim()
    : `${projectName} adalah aplikasi berbasis ${stack.name} (${scaleMeta.label}). [NEEDS INPUT: lengkapi pernyataan masalah bisnis utama dalam 2-3 kalimat konkret.]`

  const lines = [
    `# Product Requirements Document (PRD): ${projectName}`,
    '',
    `- **Tanggal:** ${today}`,
    `- **Skala Proyek:** ${scaleMeta.label} (\`${scale}\`)`,
    `- **Kompleksitas Domain:** \`${domain}\``,
    `- **Teknologi:** ${stack.name}${detected?.primaryStack?.version ? ` (${detected.primaryStack.version})` : ''}`,
    `- **Arsitektur Acuan:** ${chosenArch.name} (\`${chosenArch.id}\`)`,
    `- **Fokus Dokumen:** ${scaleMeta.focus}`,
    '',
    '## 1. Project Overview',
    '',
    overviewText,
    '',
    '### Scope & Non-Goals',
    '- **In Scope:** Fitur inti yang terdaftar pada Functional Requirements dengan standar keamanan, arsitektur, dan pengujian proyek ini.',
    '- **Non-Goals:** `[NEEDS INPUT: daftarkan fitur yang secara eksplisit ditunda agar scope tidak melebar.]`',
  ]

  if (detected?.mode === 'existing') {
    lines.push(
      '',
      '### Kondisi Codebase Existing (Terdeteksi Otomatis)',
      `- **Jumlah File Terpetakan:** ${detected.stats.totalFiles} berkas (${detected.stats.totalDirectories} direktori).`,
      `- **Direktori Utama:** ${detected.keyDirs.length ? detected.keyDirs.map((d) => `\`${d}/\``).join(', ') : '-'}`,
      `- **Database Terdeteksi:** ${detected.database.detected ? detected.database.signals.join(', ') : 'Tidak terdeteksi'}`,
      `- **Testing Terdeteksi:** ${detected.testing.hasTests ? `${detected.testing.testFileCount} file (${detected.testing.runners.join(', ') || 'custom runner'})` : 'Belum tersedia'}`,
    )
  }

  lines.push(
    '',
    '## 2. Goals & Objectives',
    '',
    '| ID | Tujuan Bisnis / Teknis | Metrik Keberhasilan Terukur |',
    '|---|---|---|',
    '| G-01 | Menyelesaikan alur kerja utama pengguna secara stabil dan akurat | `[TARGET TO DEFINE: mis. 0 error kritis pada alur transaksi utama]` |',
    '| G-02 | Menjaga standar keamanan, arsitektur, dan kualitas kode sejak hari pertama | Audit `slop-ai-indo` tanpa temuan P0 dan lulus test suite otomatis |',
  )

  if (scale === 'enterprise') {
    lines.push('| G-03 | Menjamin kesiapan operasional, isolasi data, dan kemampuan audit | Audit trail aktif 100% pada aksi sensitif & rollback plan terverifikasi |')
  }

  lines.push(
    '',
    '## 3. Target Users',
    '',
    '| Persona | Kebutuhan Utama | Konteks Penggunaan |',
    '|---|---|---|',
    ...userList.map((u) => `| ${u} | [NEEDS INPUT: kebutuhan spesifik ${u}] | [NEEDS INPUT: perangkat/frekuensi penggunaan] |`),
    '',
    '## 4. User Roles & Permissions',
    '',
    '| Role | Scope Akses | Aksi Diizinkan | Batasan Keamanan |',
    '|---|---|---|---|',
    ...roleList.map((role, idx) => {
      if (idx === 0 && /admin/i.test(role)) {
        return `| ${role} | Manajemen sistem & data operasional | Read, Create, Update, Delete teraudit | Wajib autentikasi kuat, proteksi CSRF/RBAC, dan audit log |`
      }
      return `| ${role} | Data milik sendiri / modul terkait | Read & mutasi sesuai hak akses | Tidak boleh mengakses data pengguna/tenant lain (anti-IDOR) |`
    }),
    '',
    '## 5. Functional Requirements',
    '',
    '| ID | Fitur / Kapabilitas | Prioritas | Alur Utama & Edge Cases |',
    '|---|---|---|---|',
    ...featureList.map((feat, idx) => {
      const id = `FR-${String(idx + 1).padStart(3, '0')}`
      const priority = idx < 2 ? 'Must Have' : 'Should Have'
      return `| ${id} | ${feat} | ${priority} | Happy path, validasi input gagal, empty/loading/error state, dan pembatasan hak akses |`
    }),
    '',
    '## 6. Non-Functional Requirements',
    '',
    '| Kategori | Aspek | Kriteria Target |',
    '|---|---|---|',
    ...buildNfrRows(scale, stack.category),
    '',
    '## 7. System Architecture',
    '',
    `- **Pola Terpilih:** ${chosenArch.name} (\`${chosenArch.id}\`)`,
    `- **Alasan Pemilihan:** ${chosenArch.reason}`,
    `- **Trade-off:** ${chosenArch.tradeoffs}`,
  )

  if (chosenArch.layerDiagram) {
    lines.push('', '```text', chosenArch.layerDiagram, '```')
  }

  lines.push(
    '',
    '### Struktur Direktori Acuan',
    '```text',
    ...chosenArch.folderBlueprint,
    '```',
    '',
    '### Aturan Batas Dependensi',
    ...chosenArch.dependencyRules.map((r) => `- ${r}`),
    '',
    '## 8. Database Design',
    '',
  )

  if (!effectiveHasDb) {
    lines.push(
      'Status: **Stateless / Client-Only atau Local Storage Minimal** (tidak menggunakan database relasional server langsung).',
      '- Jika aplikasi menyimpan cache/token lokal, gunakan secure storage untuk kredensial dan definisikan strategi cache invalidation serta pembersihan data saat logout.',
    )
  } else {
    lines.push(
      '### Prinsip Skema & Integritas Data',
      '- Semua perubahan skema wajib melalui migration yang reversible.',
      '- Setiap relasi wajib mendeklarasikan Foreign Key constraint (`cascade` / `restrict` sesuai aturan bisnis).',
      '- Tambahkan index eksplisit pada kolom foreign key, `status`, `slug`, dan kolom filter/sort utama.',
      '- Mutasi multi-tabel wajib dibungkus dalam transaksi ACID.',
      '- Data master/opsi dinamis disimpan di tabel referensi database, bukan di-hardcode di kode.',
      '',
      '### Daftar Entitas Inti',
      '| Tabel / Entitas | Kolom Kunci | Relasi & Indeks | Catatan Integritas |',
      '|---|---|---|---|',
      '| `users` | `id`, `name`, `email` (unique), `password_hash`, `role_id` | FK `role_id`, index `email` | Password ter-hash kuat; kolom sensitif disembunyikan dari API |',
      '| `[NEEDS INPUT: core_entity]` | `id`, `slug` (unique), `status`, `created_at` | FK ke `users`, index `(status, created_at)` | Gunakan transaksi saat mutasi status/saldo |',
    )
    if (scale === 'enterprise') {
      lines.push('| `audit_logs` | `id`, `actor_id`, `action`, `target_type`, `target_id`, `created_at` | Index `(target_type, target_id)` | Append-only untuk kepatuhan dan investigasi insiden |')
    }
  }

  lines.push('', '## 9. API Specifications', '')

  if (!effectiveNeedsApi) {
    lines.push('- Aplikasi tidak mengekspos HTTP API publik; gunakan kontrak fungsi/CLI internal yang terdokumentasi di `.slop/rules/architecture.md`.')
  } else {
    lines.push(
      '### Konvensi Kontrak API',
      '- Gunakan Clean RESTful URLs & slug (`/api/v1/resources/{slug}`); dilarang routing via query string (`?action=edit&id=1`).',
      '- Query string hanya digunakan untuk filter, sort, search, dan paginasi dengan batas maksimal (`limit <= 100`).',
      '- Gunakan HTTP status code semantik (`200`, `201`, `400`, `401`, `403`, `404`, `422`, `500`); dilarang mengembalikan `200 OK` untuk operasi gagal.',
      '- Semua response entitas wajib melalui DTO / Resource eksplisit (tidak mengembalikan raw database model).',
      '',
      '### Daftar Endpoint Awal',
      '| Method | Endpoint | Auth / Role | Request Schema | Response & Error |',
      '|---|---|---|---|---|',
      '| `POST` | `/api/v1/auth/login` | Public (rate-limited) | `email`, `password` | `200` token/session; `401`/`422` |',
      '| `GET` | `/api/v1/resources` | Authenticated | `?page=1&limit=20&search=` | `200` paginated DTO; `401` |',
      '| `POST` | `/api/v1/resources` | Role terotorisasi | Validated payload `[NEEDS INPUT]` | `201` resource DTO; `403`/`422` |',
    )
  }

  lines.push(
    '',
    '## 10. Security Requirements',
    '',
    ...buildSecurityBullets(stack.id, scale).map((s) => `- ${s}`),
    '',
    '## 11. Testing Strategy',
    '',
    `- **Framework Uji Acuan:** ${stack.testingGuidelines.frameworks.join(', ')}`,
    `- **Perintah Eksekusi:** \`${stack.testingGuidelines.commands.join('` / `')}\``,
    '',
    '### Cakupan Pengujian Wajib',
    '- **Unit Tests:** Validasi skema, aturan bisnis di Action/Service/UseCase, dan edge cases (null, batas nilai, input invalid).',
    '- **Integration / Feature Tests:** Alur autentikasi, otorisasi (401/403), mutasi database, dan penanganan kegagalan dependensi eksternal.',
    '- **Anti-Slop Testing Gate (`slop-ai-indo-test`):** Dilarang asersi hampa (`assertTrue(true)`), over-mocking unit yang diuji, atau tes flaky yang bergantung pada waktu/jaringan eksternal.',
    ...stack.testingGuidelines.rules.map((r) => `- ${r}`),
    '',
    '## 12. Development Roadmap',
    '',
    '| Fase | Fokus Deliverable | Exit Criteria |',
    '|---|---|---|',
    '| **Phase 1: Foundation** | Setup struktur arsitektur, env config, autentikasi, skema DB awal, dan CI linter | Struktur sesuai blueprint, migrasi jalan, test awal lulus |',
    '| **Phase 2: Core Features** | Implementasi seluruh fitur `Must Have` (FR-001..FR-00N) lengkap dengan validasi & error states | Seluruh feature/widget/API test lulus tanpa P0/P1 |',
    '| **Phase 3: Hardening & Audit** | Pengujian edge case, optimasi query/asset, audit menyeluruh `npx slop-ai-indo audit` | Skor audit lulus threshold rilis & 0 temuan P0 |',
  )

  if (scale === 'enterprise') {
    lines.push('| **Phase 4: Staging & Rollout** | Load testing, verifikasi rollback migrasi, audit keamanan mendalam, dan rilis bertahap | Sign-off QA, Security, dan Operations |')
  }

  lines.push(
    '',
    '## 13. Acceptance Criteria',
    '',
    ...featureList.map((feat, idx) => {
      const acId = `AC-${String(idx + 1).padStart(3, '0')}`
      const frId = `FR-${String(idx + 1).padStart(3, '0')}`
      return `- **${acId} (${frId} - ${feat}):** Alur utama berhasil diuji end-to-end, input tidak valid ditolak dengan pesan jelas, akses tanpa izin ditolak, dan loading/empty/error state terverifikasi.`
    }),
    '- **AC-QUALITY:** `npx slop-ai-indo lint` lulus tanpa pelanggaran Hard Gate dan `npx slop-ai-indo audit` tidak menemukan isu P0.',
    '- **AC-VERIFICATION:** Seluruh test suite otomatis proyek lulus sebelum rilis.',
    '',
  )

  return {
    content: lines.join('\n'),
    meta: {
      projectName,
      scale,
      domain,
      stackId: stack.id,
      architectureId: chosenArch.id,
      hasDatabase: effectiveHasDb,
      needsApi: effectiveNeedsApi,
    },
  }
}

export function validatePrdContent(markdownContent) {
  const schema = readKnowledgeJson('prd', 'schema.json')
  const presentSections = []
  const missingSections = []

  for (const section of schema.requiredSections) {
    const regex = new RegExp(section.pattern, 'im')
    if (regex.test(markdownContent)) {
      presentSections.push(section.title)
    } else {
      missingSections.push(section.title)
    }
  }

  const slopFindings = lintContent(markdownContent, 'PRD.md')
  const hardGateFindings = slopFindings.filter((f) => f.tier === 'Hard Gate')
  const unresolvedMatches = markdownContent.match(/\[(?:NEEDS INPUT|TARGET TO DEFINE)[^\]]*\]/gi) || []

  const sectionScore = Math.round((presentSections.length / schema.requiredSections.length) * 100)
  const penalty = hardGateFindings.length * 15 + Math.min(20, unresolvedMatches.length * 2)
  const score = Math.max(0, sectionScore - penalty)

  return {
    valid: missingSections.length === 0 && hardGateFindings.length === 0,
    score,
    totalRequired: schema.requiredSections.length,
    presentSections,
    missingSections,
    slopFindings,
    unresolvedPlaceholders: unresolvedMatches.length,
  }
}

export function writePrdFile(rootDir, content, { output = 'docs/PRD.md', overwrite = false } = {}) {
  const target = path.resolve(rootDir, output)
  if (fs.existsSync(target) && !overwrite) {
    return { path: target, written: false, reason: 'exists' }
  }
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, content, 'utf8')
  return { path: target, written: true }
}
