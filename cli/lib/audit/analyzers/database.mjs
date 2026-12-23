import { findLineMatches } from '../context.mjs'

export function analyzeDatabase(ctx) {
  const hasDb = Boolean(
    ctx.detected.database.detected ||
    ctx.files.some((f) => f.ext === '.sql' || f.ext === '.prisma' || /migrations?\//i.test(f.rel)),
  )

  if (!hasDb && !ctx.stack.hasDatabaseDefault) {
    return {
      id: 'database',
      applicable: false,
      checks: [],
      findings: [],
      notes: ['Proyek tidak menggunakan database (frontend/client-only tanpa sinyal DB); bobot didistribusikan secara proporsional.'],
    }
  }

  if (!hasDb && ctx.stack.hasDatabaseDefault && ctx.productionCodeFiles.length > 0) {
    // Check if any production code actually touches a DB before marking N/A vs missing migrations
    const touchesDb = ctx.productionCodeFiles.some((f) => {
      if (f.rel.startsWith('cli/lib/audit/')) return false
      const c = ctx.readFile(f.rel)
      return c && /(?:["'`]\s*(?:SELECT\s+.+\s+FROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET)\b|new\s+PDO\s*\(|\bprisma\.[a-zA-Z]+\.(?:find|create|update|delete)|\bmongoose\.connect\s*\()/i.test(c)
    })
    if (!touchesDb) {
      return {
        id: 'database',
        applicable: false,
        checks: [],
        findings: [],
        notes: ['Tidak terdeteksi penggunaan database maupun query SQL/ORM pada codebase; kategori ditandai N/A secara transparan.'],
      }
    }
  }

  const checks = []
  const findings = []

  const migrationFiles = ctx.files.filter(
    (f) => !f.isAgentMeta && (/migrations?\//i.test(f.rel) || f.ext === '.prisma' || f.ext === '.sql'),
  )

  // 1. Versioned schema / migrations presence
  if (migrationFiles.length === 0) {
    checks.push({ id: 'db-migrations', title: 'Skema database dikelola lewat migration/schema terversi', status: 'FAIL' })
    findings.push({
      priority: 'P1',
      title: 'Penggunaan database terdeteksi tanpa berkas migration atau skema terversi',
      file: null,
      line: null,
      evidence: `Sinyal DB: ${ctx.detected.database.signals.join(', ') || 'query di kode'}, tetapi 0 berkas migration/schema ditemukan.`,
      impact: 'Perubahan skema tidak dapat direproduksi antar lingkungan dan rawan inkonsistensi di produksi.',
      recommendation: 'Kelola seluruh tabel, constraint, dan perubahan skema menggunakan migration atau schema.prisma terversi.',
    })
  } else {
    checks.push({ id: 'db-migrations', title: `Skema terversi tersedia (${migrationFiles.length} berkas)`, status: 'PASS' })

    // 2. Foreign keys & indexes inspection inside migrations/schema
    let hasForeignKey = false
    let hasIndex = false
    let weakFkFiles = []

    for (const mf of migrationFiles) {
      const content = ctx.readFile(mf.rel)
      if (!content) continue
      if (/\b(?:foreignId|foreign\(|FOREIGN\s+KEY|REFERENCES|@relation|addForeignKey)\b/i.test(content)) {
        hasForeignKey = true
      }
      if (/\b(?:->index\(|->unique\(|CREATE\s+(?:UNIQUE\s+)?INDEX|@@index|@@unique|addKey)\b/i.test(content)) {
        hasIndex = true
      }
      if (/\b(?:unsignedBigInteger|bigInteger|integer)\s*\(\s*["'][a-z_]+_id["']\s*\)/i.test(content) &&
          !/\b(?:foreign\(|constrained\(|REFERENCES|addForeignKey)\b/i.test(content)) {
        weakFkFiles.push(mf.rel)
      }
    }

    if (weakFkFiles.length > 0) {
      checks.push({ id: 'db-foreign-keys', title: 'Deklarasi Foreign Key constraint pada kolom relasi', status: 'FAIL' })
      findings.push({
        priority: 'P1',
        title: 'Kolom relasi *_id dideklarasikan tanpa Foreign Key constraint',
        file: weakFkFiles[0],
        line: 1,
        evidence: `${weakFkFiles.length} berkas migration mendefinisikan kolom *_id tanpa constrained()/FOREIGN KEY.`,
        impact: 'Risiko orphan records dan rusaknya integritas referensial saat data induk dihapus.',
        recommendation: 'Gunakan foreignId()->constrained()->cascadeOnDelete() atau deklarasikan FOREIGN KEY eksplisit.',
      })
    } else if (hasForeignKey) {
      checks.push({ id: 'db-foreign-keys', title: 'Deklarasi Foreign Key constraint', status: 'PASS' })
    } else {
      checks.push({ id: 'db-foreign-keys', title: 'Deklarasi Foreign Key constraint', status: 'WARNING' })
      findings.push({
        priority: 'P2',
        title: 'Tidak ditemukan deklarasi Foreign Key pada berkas skema/migration',
        file: migrationFiles[0].rel,
        line: 1,
        evidence: `Diperiksa ${migrationFiles.length} berkas skema tanpa deklarasi FOREIGN KEY / constrained() / @relation.`,
        impact: 'Integritas relasi antar tabel hanya bergantung pada kode aplikasi.',
        recommendation: 'Pastikan relasi antar tabel dilindungi Foreign Key constraint pada level database.',
      })
    }

    if (hasIndex) {
      checks.push({ id: 'db-indexes', title: 'Deklarasi index/unique constraint pada kolom kunci', status: 'PASS' })
    } else {
      checks.push({ id: 'db-indexes', title: 'Deklarasi index pada kolom filter/pencarian', status: 'WARNING' })
      findings.push({
        priority: 'P2',
        title: 'Belum ditemukan deklarasi index eksplisit pada berkas skema/migration',
        file: migrationFiles[0].rel,
        line: 1,
        evidence: `Tidak ditemukan ->index(), ->unique(), CREATE INDEX, atau @@index pada ${migrationFiles.length} berkas skema.`,
        impact: 'Berpotensi memicu Full Table Scan saat volume data meningkat di produksi.',
        recommendation: 'Tambahkan index pada kolom yang sering digunakan pada klausa WHERE, JOIN, dan ORDER BY.',
      })
    }
  }

  // 3. Unbounded SELECT * / Model::all() check
  let unboundedCount = 0
  for (const f of ctx.productionCodeFiles) {
    const content = ctx.readFile(f.rel)
    if (!content) continue
    const matches = findLineMatches(content, /::all\(\s*\)|SELECT\s+\*\s+FROM\s+[a-zA-Z0-9_`"]+(?!.*LIMIT)/i, 2)
    for (const m of matches) {
      unboundedCount++
      if (unboundedCount <= 5) {
        findings.push({
          priority: 'P2',
          title: 'Query koleksi tanpa batas/paginasi (unbounded query)',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Memuat seluruh tabel ke memori saat data membesar dapat menyebabkan OOM crash dan latency tinggi.',
          recommendation: 'Gunakan paginasi (`paginate()`, `LIMIT/OFFSET`, atau cursor pagination) dengan batas atas eksplisit.',
        })
      }
    }
  }
  checks.push({ id: 'db-bounded-queries', title: 'Penggunaan query terbatas/terpaginasi', status: unboundedCount === 0 ? 'PASS' : 'WARNING' })

  checks.push({
    id: 'db-runtime-integrity',
    title: 'Verifikasi rencana eksekusi query (EXPLAIN) dan transaksi multi-write aktual',
    status: 'NOT VERIFIED',
    reason: 'Analisis statis tidak menjalankan query terhadap mesin database produksi/staging.',
    howToVerify: 'Uji EXPLAIN pada query utama dan pastikan seluruh mutasi multi-tabel menggunakan transaksi ACID.',
  })

  return { id: 'database', applicable: true, checks, findings }
}
