# ARCHITECTURE.md - Arsitektur Sistem Slop AI Indo

Dokumen ini menjelaskan rancangan arsitektural sistem **Slop AI Indo**, alur integrasi aturan ke dalam agen AI, serta mekanisme evaluasi dan pengiriman hasil kerja.

---

## 1. Diagram Arsitektur Tingkat Tinggi

```
+---------------------------------------------------------------------------------+
|                                 USER / DEVELOPER                                |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                          LAYER 1: ENTRY & DISCOVERY                             |
|  - Pointer Blocks: AGENTS.md, CLAUDE.md, GEMINI.md, .mdc rules                  |
|  - Plugin Doors: Antigravity, Cursor, Claude Code, Cline, Codex, Kimi, OpenCode |
|  - Installer Scripts: npx slop-ai-indo, slop.bat, slop.ps1, install.ps1         |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                       LAYER 2: CORE FILTER ENGINE (slop-ai-indo.md)             |
|  - 38 Mandatory Rules (R-01 s/d R-38)                                           |
|    * Tier 1: Hard Gate (Mutlak, Tanpa Pengecualian)                             |
|    * Tier 2: Purpose-Gate (Harus Ada Justifikasi Fungsional)                    |
|    * Tier 3: Quality Locks (Konsistensi, Spasi, Tipografi)                      |
|  - Liveliness Toolkit (Skala Dials: ENERGY / RHYTHM / MOTION)                   |
|  - Direction Binding: Menghubungkan arahan positif dari DESIGN.md               |
+---------------------------------------------------------------------------------+
                                         |
                     +-------------------+-------------------+
                     |                                       |
                     v                                       v
+---------------------------------------+   +-------------------------------------+
|     LAYER 3: ADDITIVE SKILLS          |   |      LAYER 4: DIRECTION & STYLE     |
| - slop-ai-indo-ui (Visual & Komponen)     |   | - DESIGN.md                         |
| - slop-ai-indo-copywriting (Teks & Hype)  |   |   * Kanvas Terang Enterprise        |
| - slop-ai-indo-human (Aksesibilitas/WCAG) |   |   * Siku Tegas (Radius 4px - 6px)   |
| - slop-ai-indo-layoutmobile (Responsif)   |   |   * Tipografi Modern Bersih         |
| - slop-ai-indo-code (Komentar Kode Rapi)  |   |   * Larangan Tombol Kapsul & Neon   |
| - slop-ai-indo-security (Audit Keamanan)  |   +-------------------------------------+
+---------------------------------------+
                     |                                       |
                     +-------------------+-------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                       LAYER 5: VERIFICATION & SMOKE TEST                        |
|  - Smoke Test Interaktif (R-35): Klik dan uji setiap tombol & form              |
|  - Audit Kontras Warna WCAG: contrast-check.py / contrast-mcp.py                |
|  - Verifikasi Keamanan Sandbox & Ledger: validate-findings / coverage-ledger    |
|  - Verifikasi Fungsional Langsung Bebas Cacat                                   |
+---------------------------------------------------------------------------------+
                                         |
                                         v
+---------------------------------------------------------------------------------+
|                           DELIVERABLE (KODE & UI BERSIH)                        |
+---------------------------------------------------------------------------------+
```

---

## 2. Alur Pemrosesan Data & Siklus Agen (Execution Lifecycle)

### 2.1. Inisialisasi Sesi (Session Start)
1. Agen membaca file konfigurasi root (`AGENTS.md` atau `CLAUDE.md`).
2. Pointer block mengarahkan agen untuk memuat `slop-ai-indo.md` sebagai filter inti.
3. Agen mendeteksi jenis tugas yang diminta pengguna:
   - Jika membuat/mengubah UI: Agen memuat `skills/slop-ai-indo-ui/SKILL.md` dan membaca arahan `DESIGN.md`.
   - Jika menulis konten/copy: Agen memuat `skills/slop-ai-indo-copywriting/SKILL.md`.
   - Jika memvalidasi aksesibilitas/kontras: Agen memuat `skills/slop-ai-indo-human/SKILL.md`.
   - Jika membuat layout mobile: Agen memuat `skills/slop-ai-indo-layoutmobile/SKILL.md`.
   - Jika membersihkan komentar kode: Agen memuat `skills/slop-ai-indo-code/SKILL.md`.
   - Jika melakukan audit keamanan atau review kerentanan kode/API/service: Agen memuat `skills/slop-ai-indo-security/SKILL.md`.
   - Jika mengoptimalkan efisiensi token & obrolan ringkas: Agen memuat `skills/slop-ai-indo-concise/SKILL.md`.

### 2.2. Mode Operasi: During vs After
- **Mode DURING:** Agen mengevaluasi setiap potongan kode (HTML, CSS, JS, Blade, Flutter) secara real-time terhadap aturan R-01 s/d R-38 sebelum menulisnya ke berkas.
- **Mode AFTER:** Agen membaca berkas yang sudah ada, memetakan pelanggaran ke dalam daftar temuan bernomor (misalnya: *Finding #1: Border-radius 9999px pada tombol kirim melanggar R-12*), meminta persetujuan perbaikan, lalu melakukan refactoring bertahap.

### 2.3. Hubungan Simbiotik antara `Slop AI Indo` dan `DESIGN.md`
- **`Slop AI Indo`** bertindak sebagai **Validator Negatif**: Menolak kode murahan, gradien klise, angka palsu, dan tombol kapsul lonjong.
- **`DESIGN.md`** bertindak sebagai **Arsitek Positif**: Memberikan palet warna spesifik (`#f8fafc`, `#ffffff`, `#0f172a`), ukuran padding, font sans-serif modern, dan proporsi geometri kartu presisi.
- Hasil kombinasi keduanya menghasilkan tampilan perangkat lunak kelas enterprise setara SaaS manusia profesional (seperti n8n dan Linear).

---

## 3. Komponen Utilitas & Toolkit Engine

1. **CLI Router & Commands (`cli/index.mjs`, `cli/commands/`)**:
   - Subcommand modular: `init`, `detect`, `arch`, `prd`, `config`, `audit`, `lint`, `map`, `hook`, `mcp`, `--update`.
   - Mendeteksi 13 agen coding serta membedakan mode Full Project Engineering Setup dan Quick Install.
2. **Knowledge Registry (`knowledge/`)**:
   - Data deklaratif JSON untuk 8 stack (`laravel`, `flutter`, `nextjs`, `react`, `codeigniter`, `nodejs`, `php-native`, `custom`), 7 arsitektur (`clean-architecture`, `mvc`, `hmvc`, `ddd`, `feature-first`, `modular-monolith`, `hexagonal`), skema 13 bagian PRD, serta rubrik & skema JSON audit 9 kategori.
   - Disinkronkan ke `cli/knowledge/` oleh `cli/scripts/sync-skills.mjs` untuk distribusi paket NPM.
3. **Project Engineering Engines (`cli/lib/`)**:
   - `detector.mjs` & `manifest.mjs`: deteksi proyek & manajemen `.slop/project.json`.
   - `architecture.mjs`: mesin rekomendasi arsitektur berbasis skor kriteria & generator `.slop/rules/architecture.md`.
   - `prd-generator.mjs`: generator PRD 3 skala (`mvp`, `production`, `enterprise`) dan validator anti-slop.
   - `config-generator.mjs`: komposisi konfigurasi AI spesifik proyek (`.slop/rules/*`, pointer `AGENTS.md`, `DESIGN.md`, `PROJECT_MAP.json`).
   - `audit/`: engine audit read-only 9 kategori berbobot (`engine.mjs`, `scoring.mjs`, `reporter.mjs`, dan 9 analyzer modular) dengan anti-inflation gate & laporan `PROJECT_AUDIT_REPORT.md` + `.slop/audit-latest.json`.
4. **WCAG Contrast Checker & MCP Server (`skills/slop-ai-indo-human/contrast-check.py`, `cli/bin/slop-mcp.mjs`)**:
   - Menghitung rasio luminansi relatif WCAG AA dan mengekspos 8 tool MCP via stdio JSON-RPC.
