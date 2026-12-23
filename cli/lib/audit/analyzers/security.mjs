import { findLineMatches } from '../context.mjs'

const SECRET_PATTERNS = [
  { name: 'Private Key Material', regex: /-----BEGIN\s+(?:RSA|EC|OPENSSH|DSA|PGP)\s+PRIVATE\s+KEY-----/ },
  { name: 'AWS Access Key ID', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Hardcoded OpenAI/Stripe/GitHub Token', regex: /\b(?:sk-(?:live|proj|test)-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{30,}|xox[baprs]-[A-Za-z0-9-]{16,})\b/ },
  { name: 'Hardcoded Password/Secret Assignment', regex: /(?:password|secret|api_key|apikey|jwt_secret|private_key)\s*[:=]\s*["'](?!\s*$|\$\{|process\.env|env\(|example|placeholder|changeme|dummy|test|xxx|your_)[^"']{8,}["']/i },
]

export function analyzeSecurity(ctx) {
  const checks = []
  const findings = []

  // 1. Committed .env with real-looking secrets
  const envContent = ctx.readRootFile('.env')
  if (envContent !== null) {
    const sensitive = envContent
      .split(/\r?\n/)
      .filter((l) => /^\s*(?:APP_KEY|DB_PASSWORD|JWT_SECRET|API_KEY|AWS_SECRET|STRIPE_SECRET)\s*=\s*\S+/i.test(l))
      .filter((l) => !/=\s*(?:""|''|null|changeme|secret|example|local|test)\s*$/i.test(l))

    if (sensitive.length > 0) {
      checks.push({ id: 'sec-env-file', title: 'Secret hygiene (.env tidak memuat kredensial produksi di repo)', status: 'FAIL' })
      findings.push({
        priority: 'P0',
        title: 'File .env dengan nilai sensitif ditemukan di direktori proyek',
        file: '.env',
        line: 1,
        evidence: `${sensitive.length} variabel sensitif terisi di .env (pastikan .env masuk .gitignore dan tidak ter-commit).`,
        impact: 'Risiko kebocoran kredensial database, JWT, atau API eksternal.',
        recommendation: 'Pastikan .env diabaikan di .gitignore, rotasi kredensial jika pernah ter-commit, dan simpan template kosong di .env.example.',
      })
    } else {
      checks.push({ id: 'sec-env-file', title: 'Secret hygiene (.env)', status: 'PASS' })
    }
  } else {
    checks.push({ id: 'sec-env-file', title: 'Secret hygiene (tidak ada file .env lokal berisi secret)', status: 'PASS' })
  }

  // 2. Scan production source code for hardcoded secrets, SQLi, mass assignment, XSS, eval
  let secretHits = 0
  let sqliHits = 0
  let massAssignHits = 0
  let xssHits = 0
  let storageHits = 0

  for (const f of ctx.productionCodeFiles) {
    const content = ctx.readFile(f.rel)
    if (!content) continue

    for (const sp of SECRET_PATTERNS) {
      const matches = findLineMatches(content, sp.regex, 2)
      for (const m of matches) {
        secretHits++
        findings.push({
          priority: 'P0',
          title: `Potensi kredensial hardcoded (${sp.name})`,
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Kredensial dapat diambil alih jika repositori atau bundle terdistribusi.',
          recommendation: 'Pindahkan kredensial ke environment variable atau secret manager dan rotasi kunci yang terekspos.',
        })
      }
    }

    // SQL concatenation patterns
    const sqliMatches = findLineMatches(
      content,
      /(?:DB::(?:select|raw|statement)|mysqli_query|->query)\s*\([^)]*(?:\.\s*\$(?:_GET|_POST|_REQUEST|request|id|email|slug|input)|\$\{(?:req\.|params\.|query\.|body\.|id|email))|\bSELECT\s+[^;]*\bWHERE\b[^;]*["']\s*\+\s*(?:req\.|user|id|email|input)/i,
      3,
    )
    for (const m of sqliMatches) {
      sqliHits++
      findings.push({
        priority: 'P0',
        title: 'Potensi SQL Injection (penggabungan string query)',
        file: f.rel,
        line: m.line,
        evidence: m.snippet,
        impact: 'Penyerang dapat membaca, mengubah, atau menghapus data database secara tidak sah.',
        recommendation: 'Gunakan prepared statements / parameter binding atau ORM query builder tanpa konkatenasi variabel input.',
      })
    }

    // Mass assignment ($guarded = [] / $protectFields = false / Model::create($request->all()))
    if (f.ext === '.php') {
      const maMatches = findLineMatches(
        content,
        /\bprotected\s+\$guarded\s*=\s*\[\s*\];|\bprotected\s+\$protectFields\s*=\s*false\s*;|::(?:create|update)\s*\(\s*\$request->all\(\)\s*\)/i,
        3,
      )
      for (const m of maMatches) {
        massAssignHits++
        findings.push({
          priority: 'P0',
          title: 'Kerentanan Mass Assignment pada Model/Controller PHP',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Penyerang dapat menyuntikkan atribut sensitif seperti role, is_admin, atau balance.',
          recommendation: 'Deklarasikan $fillable / $allowedFields eksplisit dan gunakan hanya $request->validated().',
        })
      }
    }

    // XSS / unsafe execution
    const xssMatches = findLineMatches(
      content,
      /\bdangerouslySetInnerHTML\s*=|\{!!\s*\$(?:request|_GET|_POST)|\becho\s+\$(?:_GET|_POST|_REQUEST)\b|(?<![/'".\w])\beval\s*\(/i,
      3,
    )
    for (const m of xssMatches) {
      xssHits++
      findings.push({
        priority: 'P1',
        title: 'Potensi XSS atau eksekusi kode tidak aman (unsafe sink)',
        file: f.rel,
        line: m.line,
        evidence: m.snippet,
        impact: 'Dapat memicu Cross-Site Scripting (XSS) atau arbitrary code execution jika input berasal dari pengguna.',
        recommendation: 'Sanitasi HTML secara ketat (DOMPurify / esc() / htmlspecialchars) dan hindari eval().',
      })
    }

    // Stack-specific checks: Flutter insecure storage / Next.js NEXT_PUBLIC secrets
    if (f.ext === '.dart') {
      const dartSec = findLineMatches(
        content,
        /(?:SharedPreferences|prefs)\.setString\s*\(\s*["'][^"']*(?:token|password|secret|pin|jwt)[^"']*["']|["']http:\/\/(?!localhost|127\.0\.0\.1|10\.0\.2\.2)[^"']+["']/i,
        3,
      )
      for (const m of dartSec) {
        storageHits++
        findings.push({
          priority: 'P1',
          title: 'Penyimpanan token tidak aman atau koneksi HTTP cleartext di Flutter',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Token autentikasi di SharedPreferences tersimpan plaintext; HTTP non-TLS rentan penyadapan MITM.',
          recommendation: 'Gunakan flutter_secure_storage untuk token/kredensial dan wajibkan HTTPS/TLS untuk endpoint produksi.',
        })
      }
    }

    if (ctx.stack.id === 'nextjs') {
      const nextPub = findLineMatches(
        content,
        /\bNEXT_PUBLIC_[A-Z0-9_]*(?:SECRET|PASSWORD|PRIVATE_KEY|TOKEN|DB_URL)\b/,
        2,
      )
      for (const m of nextPub) {
        secretHits++
        findings.push({
          priority: 'P0',
          title: 'Paparan variabel rahasia via prefix NEXT_PUBLIC_',
          file: f.rel,
          line: m.line,
          evidence: m.snippet,
          impact: 'Variabel NEXT_PUBLIC_* dibundle ke client-side JavaScript dan dapat dibaca publik.',
          recommendation: 'Hapus prefix NEXT_PUBLIC_ dan akses variabel rahasia hanya di Server Components / Route Handlers.',
        })
      }
    }
  }

  checks.push({ id: 'sec-hardcoded-secrets', title: 'Pemeriksaan hardcoded secrets & private keys', status: secretHits === 0 ? 'PASS' : 'FAIL' })
  checks.push({ id: 'sec-sqli-patterns', title: 'Pemeriksaan pola SQL injection statis', status: sqliHits === 0 ? 'PASS' : 'FAIL' })
  checks.push({ id: 'sec-mass-assignment', title: 'Pemeriksaan proteksi mass assignment', status: massAssignHits === 0 ? 'PASS' : 'FAIL' })
  checks.push({ id: 'sec-xss-sinks', title: 'Pemeriksaan XSS & unsafe execution sinks', status: xssHits === 0 ? 'PASS' : 'FAIL' })
  if (ctx.stack.id === 'flutter') {
    checks.push({ id: 'sec-flutter-storage', title: 'Pemeriksaan secure storage & TLS pada Flutter', status: storageHits === 0 ? 'PASS' : 'FAIL' })
  }

  // Honest NOT VERIFIED for semantic/runtime security controls
  checks.push({
    id: 'sec-runtime-authz',
    title: 'Verifikasi runtime authorization, IDOR lintas-user, dan header produksi',
    status: 'NOT VERIFIED',
    reason: 'Pemeriksaan statis tidak dapat membuktikan kontrol otorisasi per-endpoint dan konfigurasi TLS/proxy produksi.',
    howToVerify: 'Lakukan review terarah dengan skill slop-ai-indo-security dan uji endpoint 401/403 antar-user di sandbox lokal.',
  })

  return { id: 'security', applicable: true, checks, findings }
}
