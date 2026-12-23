import { findLineMatches } from '../context.mjs'

export function analyzeArchitecture(ctx) {
  const checks = []
  const findings = []

  // 1. Structure organization check
  const rootCodeFiles = ctx.productionCodeFiles.filter((f) => !f.rel.includes('/'))
  if (ctx.productionCodeFiles.length >= 6 && rootCodeFiles.length > ctx.productionCodeFiles.length * 0.6) {
    checks.push({ id: 'arch-folder-org', title: 'Organisasi struktur direktori terkelola', status: 'FAIL' })
    findings.push({
      priority: 'P1',
      title: 'Mayoritas berkas kode menumpuk di direktori root tanpa pemisahan layer/modul',
      file: null,
      line: null,
      evidence: `${rootCodeFiles.length} dari ${ctx.productionCodeFiles.length} berkas kode berada langsung di root.`,
      impact: 'Sulit memisahkan tanggung jawab, menguji modul terisolasi, dan melakukan skalabilitas tim.',
      recommendation: 'Terapkan struktur folder sesuai rekomendasi `npx slop-ai-indo arch` (mis. src/, app/, features/, atau modules/).',
    })
  } else {
    checks.push({ id: 'arch-folder-org', title: 'Organisasi struktur direktori terkelola', status: 'PASS' })
  }

  // 2. Fat controller detection
  let fatControllers = 0
  for (const f of ctx.productionCodeFiles) {
    if (!/controller/i.test(f.rel)) continue
    const content = ctx.readFile(f.rel)
    if (!content) continue
    const lineCount = content.split(/\r?\n/).length
    if (lineCount > 220) {
      fatControllers++
      findings.push({
        priority: 'P1',
        title: `Fat Controller (${lineCount} baris)`,
        file: f.rel,
        line: 1,
        evidence: `${f.rel} memiliki ${lineCount} baris (>220 baris).`,
        impact: 'Melanggar Single Responsibility Principle; logika bisnis sulit digunakan ulang dan diuji.',
        recommendation: 'Ekstrak validasi ke FormRequest/Validator dan logika bisnis ke Action/Service class.',
      })
    }
  }
  checks.push({ id: 'arch-fat-controllers', title: 'Disiplin Skinny Controller (tidak ada controller >220 baris)', status: fatControllers === 0 ? 'PASS' : 'FAIL' })

  // 3. Layer boundary violations (DB queries inside Views/Blade, or HTTP calls inside Flutter build())
  let boundaryViolations = 0
  for (const f of ctx.productionCodeFiles) {
    const content = ctx.readFile(f.rel)
    if (!content) continue

    if (/views?\//i.test(f.rel) || f.rel.endsWith('.blade.php')) {
      const dbInView = findLineMatches(content, /\b(?:DB::(?:table|select)|App\\Models\\[A-Za-z]+::|mysqli_query|\$pdo->query)\b/, 2)
      for (const m of dbInView) {
        boundaryViolations++
        findings.push({
          priority: 'P1',
          title: 'Pelanggaran batas layer: query database langsung di dalam View',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Memicu N+1 query tersembunyi, mengaburkan alur data, dan mematahkan pemisahan MVC.',
          recommendation: 'Pindahkan pengambilan data ke Controller/Service/Query object dan kirimkan data siap render ke View.',
        })
      }
    }

    if (f.ext === '.dart' && /presentation\//i.test(f.rel)) {
      const httpInUi = findLineMatches(content, /\b(?:Dio\(\)|http\.(?:get|post|put|delete)\s*\()/, 2)
      for (const m of httpInUi) {
        boundaryViolations++
        findings.push({
          priority: 'P1',
          title: 'Pelanggaran batas layer: pemanggilan HTTP langsung di Presentation layer Flutter',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Mengikat UI secara langsung pada transport API dan menghambat unit testing serta offline handling.',
          recommendation: 'Pindahkan pemanggilan API ke DataSource/Repository dan akses melalui State Controller/Bloc/Provider.',
        })
      }
    }
  }
  checks.push({ id: 'arch-layer-boundaries', title: 'Kepatuhan batas layer (View/Presentation bebas akses DB/HTTP mentah)', status: boundaryViolations === 0 ? 'PASS' : 'FAIL' })

  // 4. Architecture documentation / blueprint presence
  const hasArchDoc =
    ctx.hasFile('.slop/rules/architecture.md') ||
    ctx.hasFile('ARCHITECTURE.md') ||
    ctx.hasFile('docs/ARCHITECTURE.md')

  if (hasArchDoc) {
    checks.push({ id: 'arch-blueprint', title: 'Panduan arsitektur proyek terdokumentasi', status: 'PASS' })
  } else {
    checks.push({ id: 'arch-blueprint', title: 'Panduan arsitektur proyek terdokumentasi', status: 'WARNING' })
    findings.push({
      priority: 'P3',
      title: 'Belum ada panduan arsitektur tertulis untuk proyek ini',
      file: null,
      line: null,
      evidence: 'Tidak ditemukan .slop/rules/architecture.md maupun ARCHITECTURE.md.',
      impact: 'AI Agent dan kontributor baru tidak memiliki acuan batas layer dan struktur modul yang konsisten.',
      recommendation: 'Jalankan `npx slop-ai-indo arch --write` untuk menghasilkan panduan arsitektur spesifik stack.',
    })
  }

  checks.push({
    id: 'arch-circular-deps',
    title: 'Analisis graf ketergantungan sirkular dan kohesi domain mendalam',
    status: 'NOT VERIFIED',
    reason: 'Diperlukan analisis graf impor lintas modul atau review arsitektur menyeluruh.',
    howToVerify: 'Lakukan review lintas modul dengan skill slop-ai-indo-audit atau tool dependency cruiser/madge.',
  })

  return { id: 'architecture', applicable: true, checks, findings }
}
