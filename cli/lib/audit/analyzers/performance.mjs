import path from 'node:path'
import { findLineMatches } from '../context.mjs'

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.svg'])
const STYLE_OR_UI_EXTS = new Set(['.css', '.scss', '.sass', '.less', '.html', '.htm', '.php', '.jsx', '.tsx', '.vue', '.svelte'])
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024

export function analyzePerformance(ctx) {
  const checks = []
  const findings = []

  let nPlusOneHits = 0
  let flutterLeakHits = 0
  let heavyTransitionHits = 0
  let nextImgHits = 0

  for (const f of ctx.productionCodeFiles) {
    const content = ctx.readFile(f.rel)
    if (!content) continue

    // 1. N+1 query heuristic: DB/ORM query inside foreach/for loop body
    const lines = content.split(/\r?\n/)
    for (let i = 0; i < lines.length; i++) {
      if (/\b(?:foreach|for)\s*\(/.test(lines[i])) {
        const windowBlock = lines.slice(i, Math.min(lines.length, i + 12)).join('\n')
        if (/\b(?:DB::(?:select|table)|::where\(|::find\(|prisma\.[a-zA-Z]+\.find|await\s+db\.query)\b/.test(windowBlock)) {
          nPlusOneHits++
          if (nPlusOneHits <= 5) {
            findings.push({
              priority: 'P1',
              title: '[B-06] Indikasi query database di dalam loop (potensi N+1)',
              file: f.rel,
              line: i + 1,
              evidence: lines[i].trim().slice(0, 140),
              impact: 'Menyebabkan puluhan hingga ribuan kueri berulang dan bottleneck saat data bertumbuh.',
              recommendation: 'Gunakan eager loading (with()/include) atau batch query (WHERE IN) di luar loop.',
            })
          }
        }
      }
    }

    // 2. CSS transition: all reflow hazard (styling & UI markup files only)
    if (STYLE_OR_UI_EXTS.has(f.ext)) {
      const transMatches = findLineMatches(content, /transition\s*:\s*all\b|\btransition-all\b/, 2)
      for (const m of transMatches) {
        heavyTransitionHits++
        if (heavyTransitionHits <= 4) {
          findings.push({
            priority: 'P2',
            title: '[R-09] Penggunaan transition: all yang memicu reflow mahal',
            file: f.rel,
            line: m.line,
            evidence: m.snippet,
            impact: 'Menurunkan frame rate interaksi UI pada perangkat berspesifikasi rendah.',
            recommendation: 'Gunakan transisi properti spesifik GPU (transform, opacity, color / transition-colors).',
          })
        }
      }
    }

    // 3. Flutter controller lifecycle / memory leak check
    if (f.ext === '.dart') {
      const createsController = /\b(?:TextEditingController|ScrollController|AnimationController|FocusNode|PageController)\s*\(/.test(content)
      if (createsController && !/\bdispose\s*\(\s*\)/.test(content)) {
        flutterLeakHits++
        findings.push({
          priority: 'P1',
          title: 'Controller Flutter dibuat tanpa method dispose() (potensi memory leak)',
          file: f.rel,
          line: 1,
          evidence: `Controller/FocusNode diinisialisasi di ${f.rel} tanpa ditemukan override dispose().`,
          impact: 'Memicu kebocoran memori dan penurunan performa saat pengguna berpindah halaman berulang kali.',
          recommendation: 'Override dispose() dan panggil controller.dispose() untuk seluruh controller dan subscription.',
        })
      }
    }

    // 4. Next.js raw <img> check
    if (ctx.stack.id === 'nextjs' && (f.ext === '.tsx' || f.ext === '.jsx')) {
      const imgMatches = findLineMatches(content, /<img\s+[^>]*src=/i, 2)
      for (const m of imgMatches) {
        nextImgHits++
        if (nextImgHits <= 3) {
          findings.push({
            priority: 'P3',
            title: 'Penggunaan tag <img> mentah pada Next.js',
            file: f.rel,
            line: m.line,
            evidence: m.snippet,
            impact: 'Melewatkan optimasi ukuran gambar otomatis, lazy loading, dan pencegahan CLS dari next/image.',
            recommendation: 'Gunakan komponen `next/image` dengan dimensi width/height atau sizes yang eksplisit.',
          })
        }
      }
    }
  }

  // 5. Oversized image assets
  const largeImages = ctx.files.filter(
    (f) => !f.isAgentMeta && IMAGE_EXTS.has(path.extname(f.rel).toLowerCase()) && f.size > MAX_IMAGE_BYTES,
  )
  for (const img of largeImages.slice(0, 5)) {
    findings.push({
      priority: 'P2',
      title: `Aset gambar berukuran besar (${(img.size / (1024 * 1024)).toFixed(2)} MB)`,
      file: img.rel,
      line: null,
      evidence: `${img.rel} berukuran ${Math.round(img.size / 1024)} KB (>1536 KB).`,
      impact: 'Memperlambat waktu muat halaman (LCP) dan memperbesar ukuran bundle aplikasi.',
      recommendation: 'Kompres gambar atau konversi ke format modern (WebP/AVIF) dengan resolusi sesuai kebutuhan tampilan.',
    })
  }

  checks.push({ id: 'perf-n-plus-one', title: 'Pemeriksaan indikasi N+1 query dalam loop', status: nPlusOneHits === 0 ? 'PASS' : 'FAIL' })
  checks.push({ id: 'perf-transitions', title: 'Bebas transisi CSS global (transition-all)', status: heavyTransitionHits === 0 ? 'PASS' : 'WARNING' })
  checks.push({ id: 'perf-asset-size', title: 'Ukuran aset media terkendali (<1.5 MB)', status: largeImages.length === 0 ? 'PASS' : 'WARNING' })
  if (ctx.stack.id === 'flutter') {
    checks.push({ id: 'perf-flutter-disposal', title: 'Disposal lifecycle controller Flutter', status: flutterLeakHits === 0 ? 'PASS' : 'FAIL' })
  }

  checks.push({
    id: 'perf-runtime-profiling',
    title: 'Profiling runtime (latency p95, memori, bundle size & load test)',
    status: 'NOT VERIFIED',
    reason: 'Benchmark performa runtime memerlukan eksekusi aplikasi terhadap beban data nyata.',
    howToVerify: 'Lakukan profiling dengan Lighthouse/DevTools, Flutter DevTools, atau query EXPLAIN di staging.',
  })

  return { id: 'performance', applicable: true, checks, findings }
}
