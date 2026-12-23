---
name: slop-ai-indo-audit
description: "Audit proyek menyeluruh dan scoring objektif 9 kategori berbasis bukti (Code Quality, Architecture, Security, Performance, Database, Testing, Maintainability, Documentation, Best Practices) untuk kesiapan produksi."
allowed-tools: Read Glob Grep Bash
---
# slop-ai-indo-audit

> Audit Proyek Menyeluruh & Scoring Objektif 9 Kategori Berbasis Bukti

> Bagian dari sistem Slop AI Indo. Digunakan bersama `slop-ai-indo.md` (inti) dan engine CLI `npx slop-ai-indo audit`. Skill ini memandu AI Coding Agent menjalankan audit proyek menyeluruh secara read-only, bebas halusinasi, dan berbasis bukti kode aktual untuk menentukan kesiapan produksi.

## Aturan Mutlak Sebelum Memulai

1. **Read-Only Audit:** Dilarang mengubah, menghapus, atau memindahkan file kode sumber proyek selama fase audit sebelum pengguna menyetujui laporan hasil audit.
2. **Evidence-First (R-36, R-38):** Setiap temuan wajib menyertakan lokasi berkas, fungsi/komponen, nomor baris, dan cuplikan bukti nyata. Dilarang mengarang temuan atau mengasumsikan fitur bekerja hanya karena file-nya ada.
3. **Pisahkan Kepastian:** Bedakan secara tegas antara masalah yang terbukti (`FAIL`), potensi risiko (`WARNING`), dan bagian yang tidak dapat diverifikasi (`NOT VERIFIED`).
4. **Hemat Token (Start From Machine Output):** Baca `.slop/project.json`, `PROJECT_MAP.json`, dan `.slop/audit-latest.json` terlebih dahulu (atau jalankan `npx slop-ai-indo audit`) sebelum membaca file sumber secara selektif. Dilarang recursive scan ke `node_modules/`, `vendor/`, `.git/`, `dist/`, `build/`.
5. **Anti-Inflasi Skor:** Jangan memberikan skor tinggi hanya karena struktur folder terlihat rapi. Jika terdapat temuan `P0 Critical`, Overall Score tidak boleh melampaui 59 dan verdict wajib `NOT APPROVED FOR PRODUCTION`.

## 9 Kategori Audit & Bobot Standar

| No | Kategori | Bobot | Fokus Pemeriksaan Semantik Agent |
|---|---|---|---|
| 1 | Security | 18% | Auth, RBAC, IDOR lintas-user, SQLi, XSS, CSRF, validasi input backend, upload file, penyimpanan token, kebocoran env/secret |
| 2 | Code Quality | 14% | Duplikasi logika, fungsi terlalu kompleks, dead code, silent catch, error handling tak tertangani, kesesuaian standar bahasa |
| 3 | Architecture & Design | 13% | Konsistensi arsitektur terpilih, batas layer, dependency antar-modul, potensi circular dependency, separation of concerns |
| 4 | Testing & Reliability | 12% | Unit/integration/feature/widget test, validasi form, edge cases, skenario offline/timeout/error recovery, anti fake-mock |
| 5 | Database Design | 11% | Struktur relasi, foreign key, indexing, tipe data, nullable/default, transaksi ACID, migration reversible, potensi data korup |
| 6 | Performance | 10% | Query lambat, N+1 query, query berulang, unbounded queries, penggunaan memori, asset/gambar besar, widget rebuild / disposal |
| 7 | Maintainability | 8% | Technical debt, ukuran modul, kedalaman nesting, dependency outdated/unused, lockfile & gitignore hygiene |
| 8 | Best Practices | 8% | Konsistensi UI/UX lintas halaman, empty/loading/error state (R-27), responsivitas (R-03), kontras WCAG (R-25), Clean RESTful URLs |
| 9 | Documentation | 6% | Akurasi README, kelengkapan PRD, panduan arsitektur, `.env.example`, ketiadaan klaim fiktif (R-36) |

*Catatan:* Jika proyek tidak menggunakan database (mis. frontend stateless murni), tandai kategori Database sebagai `N/A` dan renormalisasi bobot 8 kategori lainnya ke 100% secara transparan.

## Ekstensi Pemeriksaan per Teknologi

- **Laravel / CodeIgniter / PHP Native:** Periksa FormRequest/Validation, `$fillable`/`$allowedFields`, Eloquent N+1, `JsonResource`, `DB::transaction`, migration FK & index, `esc()`/`htmlspecialchars()`, serta konfigurasi `.env`.
- **Flutter:** Periksa pemisahan Presentation/Domain/Data, `dispose()` controller/stream, `flutter_secure_storage`, HTTP/TLS, `SafeArea` & overflow, `pubspec.yaml`, konfigurasi release Android/iOS (signing, R8/ProGuard, minSdk/targetSdk, debug banner/logging).
- **Next.js / React:** Periksa batas Server vs Client Component (`'use client'`, `server-only`), kebocoran `NEXT_PUBLIC_*`, sanitasi XSS, validasi Server Actions/Route Handlers, loading/error boundaries, dan optimasi gambar/bundle.
- **Node.js:** Periksa validasi env saat startup, skema input Zod/Joi, central error handler tanpa stack trace leak, paginasi, parameterized SQL/ORM, dan redaksi log sensitif.

## Alur Eksekusi Audit

1. **Langkah 1 (Baseline Deterministik):** Jalankan `npx slop-ai-indo audit` (atau baca `.slop/audit-latest.json` jika baru dibuat) untuk mengumpulkan bukti statis 9 kategori dan daftar item `NOT VERIFIED`.
2. **Langkah 2 (Inventory Fitur & Alur Bisnis):** Petakan seluruh fitur nyata dari routes, controllers, screens, atau modul utama. Periksa fitur setengah jadi, tombol mati (R-26), dan missing features kritis.
3. **Langkah 3 (Verifikasi Item `NOT VERIFIED`):** Telusuri langsung kode yang berkaitan dengan item `NOT VERIFIED` (mis. otorisasi lintas-user, transaksi database, UI empty/loading/error state, race condition, lifecycle resource).
4. **Langkah 4 (Uji Aman Jika Diizinkan):** Jika lingkungan memungkinkan dan aman tanpa menyentuh data produksi, jalankan test/analyzer read-only (mis. `npm test`, `php artisan test`, `flutter analyze`, `flutter test`). Jika tidak bisa dijalankan, tandai `NOT VERIFIED` beserta alasannya.
5. **Langkah 5 (Konsolidasi Laporan):** Simpan hasil final ke `PROJECT_AUDIT_REPORT.md` mencakup:
   - Executive Summary, Overall Project Score (0-100), dan Final Verdict (`APPROVED FOR PRODUCTION` / `APPROVED WITH CONDITIONS` / `NEEDS IMPROVEMENT` / `NOT APPROVED FOR PRODUCTION`).
   - Tabel Category Scores (bobot, cakupan terverifikasi, skor, status `PASS`/`WARNING`/`FAIL`/`NOT VERIFIED`, dan alasan skor).
   - Temuan Critical & High (`P0` & `P1`) dengan bukti lokasi file & baris.
   - Temuan Warnings & Suggestions (`P2` & `P3`), termasuk UI/UX dan Technical Debt.
   - Daftar `NOT VERIFIED` beserta panduan verifikasi.
   - Improvement Roadmap berurutan `P0 -> P1 -> P2 -> P3`.
