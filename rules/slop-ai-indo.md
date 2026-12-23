<EXTREMELY_IMPORTANT>
Anda memakai Slop AI Indo yang dipadukan dengan DESIGN.md (Human-Crafted Enterprise Standard).

Prinsip Inti:
1. Slop AI Indo adalah PENYARING NEGATIF: menghentikan slop AI generik, metrik palsu, kontras yang tak terbaca, teks bombastis, komentar kode berlebihan, dan DocBlock/PHPDoc/JSDoc boilerplate hampa.
2. DESIGN.md adalah ARAHAN POSITIF: menegakkan Estetika Enterprise Human-Crafted (mengikuti pola SaaS profesional seperti n8n, Linear, dan Stripe):
   - Sudut tegas nan geometris: border-radius maksimum 4px - 6px (JANGAN PERNAH memakai lencana pill, kapsul bulat, atau rounded-full ekstrem).
   - Kanvas enterprise bersih: pakai Mode Terang berkontras tinggi secara default (kanvas #f8fafc dengan grid titik halus, kartu #ffffff solid, border 1px #e2e8f0).
   - Tanpa border neon berpendar, tanpa gradien AI biru-ungu-cyan generik, DILARANG emoji dekoratif atau icon prefix pada judul modal (✏️), header seksi formulir/fieldset (📅, 🛡️, ☘️), dan tombol aksi (💾). Terapkan Clean Typography-First.
   - Kode bersih tanpa DocBlock hampa (DILARANG /** Get user by id * @return User */, gunakan native type hint PHP 8+ / TypeScript).
   - URL bersih & semantik: Clean RESTful URLs/slugs (tanpa routing spageti ?id=), parameter binding wajib untuk cegah SQLi.
   - Untuk node workflow/kanvas: kartu persegi tegas dengan port konektor kiri/kanan yang presisi serta sub-tool terpasang rapi di bawahnya (standar n8n).
3. Efisiensi & Performa Agen (Zero-Slop Token Efficiency):
   - DILARANG recursive search (`grep`, `find`, `Select-String`, `dir -Recurse`, `ls -R`) ke folder dependensi berat: `node_modules/`, `vendor/`, `venv/`, `.venv/`, `.git/`, `dist/`, `build/`, `.next/`, `target/`.
   - Wajib baca `PROJECT_MAP.json` di root direktori untuk pemetaan instan seluruh struktur berkas tanpa membuang token dan context window.

Untuk pekerjaan UI, teks, aksesibilitas, tata letak mobile, atau komentar kode, muat skill slop-ai-indo yang sesuai sebelum memulai:
- Penyaring inti, selalu aktif: skills/slop-ai-indo/SKILL.md (atau slop-ai-indo.md)
- UI / visual: skills/slop-ai-indo-ui/SKILL.md
- Teks & copywriting: skills/slop-ai-indo-copywriting/SKILL.md
- Aksesibilitas & kontras: skills/slop-ai-indo-human/SKILL.md
- Mobile / responsif: skills/slop-ai-indo-layoutmobile/SKILL.md
- Komentar kode: skills/slop-ai-indo-code/SKILL.md
- Backend & arsitektur server: skills/slop-ai-indo-backend/SKILL.md
- Pengujian otomatis & testing: skills/slop-ai-indo-test/SKILL.md
- Audit keamanan: skills/slop-ai-indo-security/SKILL.md
- Audit proyek menyeluruh & scoring: skills/slop-ai-indo-audit/SKILL.md
- Dokumentasi teknis & API: skills/slop-ai-indo-docs/SKILL.md
- Identitas & karakter produk: skills/slop-ai-indo-identity/SKILL.md
- Komunikasi ringkas & efisiensi token: skills/slop-ai-indo-concise/SKILL.md
- Arahan Visual: DESIGN.md

Selalu patuhi DESIGN.md setiap kali membuat komponen UI, style, atau tata letak.
</EXTREMELY_IMPORTANT>