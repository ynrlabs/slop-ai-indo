import { findLineMatches } from '../context.mjs'

export function analyzeBestPractices(ctx) {
  const checks = []
  const findings = []

  // 1. Clean RESTful URLs check (B-09)
  let uglyUrlHits = 0
  let rawModelRespHits = 0
  let usesEnvVars = false

  for (const f of ctx.productionCodeFiles) {
    const content = ctx.readFile(f.rel)
    if (!content) continue

    if (/\b(?:process\.env\.|env\(|getenv\(|String\.fromEnvironment)\b/.test(content)) {
      usesEnvVars = true
    }

    const ugly = findLineMatches(
      content,
      /href\s*=\s*["'][^"']*(?:\.php\?(?:id|action|page)=|\?(?:action=(?:edit|delete|create)|page=[a-zA-Z0-9_-]+))["']/i,
      2,
    )
    for (const m of ugly) {
      uglyUrlHits++
      if (uglyUrlHits <= 4) {
        findings.push({
          priority: 'P2',
          title: '[B-09] Pola routing URL berbasis query string (?id= / ?action= / ?page=)',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Merusak standar Clean RESTful URL, SEO, dan meningkatkan risiko manipulasi IDOR.',
          recommendation: 'Gunakan rute semantik berbasis path atau slug (`/articles/{slug}`, `/users/{id}/edit`).',
        })
      }
    }

    // Laravel raw Eloquent response check (B-11)
    if (ctx.stack.id === 'laravel' && /Controller\.php$/i.test(f.rel)) {
      const rawResp = findLineMatches(
        content,
        /return\s+response\(\)->json\(\s*\$(?:user|users|order|orders|model|item|items)\s*\)/,
        2,
      )
      for (const m of rawResp) {
        rawModelRespHits++
        findings.push({
          priority: 'P2',
          title: '[B-11] Pengembalian model mentah langsung ke JSON response',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Kolom internal database dapat bocor ke publik dan kontrak API menjadi rapuh.',
          recommendation: 'Bungkus response dengan Laravel JsonResource atau DTO eksplisit.',
        })
      }
    }
  }

  checks.push({ id: 'bp-clean-urls', title: 'Konvensi Clean RESTful URLs (B-09)', status: uglyUrlHits === 0 ? 'PASS' : 'WARNING' })

  if (ctx.stack.id === 'laravel') {
    checks.push({ id: 'bp-api-resources', title: 'Penggunaan API Resource / DTO pada Controller (B-11)', status: rawModelRespHits === 0 ? 'PASS' : 'WARNING' })
  }

  // 2. .env.example template presence when environment variables are used
  if (usesEnvVars && !ctx.hasFile('.env.example') && !ctx.hasFile('.env.sample')) {
    checks.push({ id: 'bp-env-example', title: 'Template konfigurasi .env.example tersedia', status: 'WARNING' })
    findings.push({
      priority: 'P2',
      title: 'Kode menggunakan environment variable tanpa berkas .env.example',
      file: null,
      line: null,
      evidence: 'Ditemukan pembacaan env variable di kode produksi tetapi .env.example tidak ada.',
      impact: 'Onboarding developer baru dan deployment CI/CD rawan gagal akibat konfigurasi tidak terdokumentasi.',
      recommendation: 'Tambahkan .env.example berisi seluruh key konfigurasi dengan nilai kosong/dummy aman.',
    })
  } else {
    checks.push({ id: 'bp-env-example', title: 'Template konfigurasi environment', status: 'PASS' })
  }

  // 3. AI engineering context & token-efficiency map
  const hasMap = ctx.hasFile('PROJECT_MAP.json')
  const hasAiGuide = ctx.hasFile('AGENTS.md') || ctx.hasFile('CLAUDE.md') || ctx.hasFile('GEMINI.md')
  if (hasMap && hasAiGuide) {
    checks.push({ id: 'bp-ai-context', title: 'Konfigurasi AI Agent & PROJECT_MAP.json aktif', status: 'PASS' })
  } else {
    checks.push({ id: 'bp-ai-context', title: 'Konfigurasi AI Agent & PROJECT_MAP.json', status: 'WARNING' })
    findings.push({
      priority: 'P3',
      title: 'Konfigurasi AI Agent atau PROJECT_MAP.json belum lengkap',
      file: null,
      line: null,
      evidence: `AGENTS/CLAUDE/GEMINI=${hasAiGuide}, PROJECT_MAP.json=${hasMap}.`,
      impact: 'AI Coding Agent berisiko memindai folder berat dan menghasilkan kode di luar konvensi proyek.',
      recommendation: 'Jalankan `npx slop-ai-indo init` atau `npx slop-ai-indo map` untuk melengkapi konteks proyek.',
    })
  }

  // 4. UI/UX visual consistency (honest NOT VERIFIED for live rendering & visual spacing)
  if (['fullstack', 'frontend', 'mobile'].includes(ctx.stack.category)) {
    checks.push({
      id: 'bp-ui-ux-visual',
      title: 'Konsistensi visual UI/UX lintas halaman, responsive, dan kontras WCAG',
      status: 'NOT VERIFIED',
      reason: 'Konsistensi tampilan, spacing, empty/loading/error state, dan responsivitas lintas layar memerlukan inspeksi visual langsung.',
      howToVerify: 'Lakukan pemeriksaan UI/UX menyeluruh dengan skill slop-ai-indo-audit, contrast-check.py, dan uji klik interaktif (R-35).',
    })
  }

  return { id: 'best-practices', applicable: true, checks, findings }
}
