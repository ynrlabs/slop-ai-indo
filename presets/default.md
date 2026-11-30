# DESIGN.md — Human-Crafted

> **Referensi gaya:** n8n · Linear · Stripe · Notion
> **Satu kalimat:** Kanvas terang bersih, sudut siku tegas, satu aksen solid, tanpa kesan "template AI".

**Tujuan:** standar baku visual dan arsitektur UI harian untuk semua proyek perangkat lunak (Web, SaaS, Mobile/Flutter, Laravel).

**Pasangan wajib:** [`slop-ai-indo.md`](./slop-ai-indo.md).
* `slop-ai-indo.md` → membuang elemen klise dan sampah khas AI.
* `DESIGN.md` (ini) → mendikte bentuk fisik, geometri, palet, hierarki, dan standar kode, agar hasil terlihat seperti buatan tim desainer manusia profesional.

---

## Daftar Isi

1. [Prinsip Geometri](#1-prinsip-geometri-siku-tegas--presisi)
2. [Design Tokens & Palet Warna](#2-design-tokens--palet-warna)
3. [Komponen Dasar](#3-komponen-dasar)
4. [Node & Alur Kerja (Gaya n8n)](#4-node--alur-kerja-gaya-n8n)
5. [Tipografi & Ikonografi](#5-tipografi--ikonografi)
6. [Spacing & Layout](#6-spacing--layout)
7. [Standar Kode & Arsitektur](#7-standar-kode--arsitektur)
8. [Aturan untuk Agen AI](#8-aturan-untuk-agen-ai)
9. [Checklist Cepat](#9-checklist-cepat)

---

## 1. Prinsip Geometri: Siku Tegas & Presisi

AI cenderung membuat sudut membulat berlebihan (pill/kapsul, `12px`–`24px`, `rounded-full`). Hasilnya terasa seperti template mainan atau bot generik. **Siku tegas adalah ciri paling cepat yang membedakan UI buatan manusia.**

| Elemen | Radius | Catatan |
|---|---|---|
| Kartu, panel | `4px`–`6px` | Maksimal `6px`. Bukan balon. |
| Tombol | `4px`–`6px` | **Dilarang** pill / kapsul |
| Input & form field | `4px` | Border solid 1px tegas |
| Badge, tag, status | `3px`–`4px` | Hindari bentuk lonjong/oval |
| Node (kanvas alur) | `5px` | Lihat bagian 4 |
| Avatar pengguna | `50%` | **Satu-satunya** bentuk bulat penuh |

**Border**
* Hairline `1px solid` di semua kontainer.
* Terang: `#e2e8f0` (default), `#cbd5e1` (hover).
* Gelap: `#27272a`.
* ❌ Dilarang glow/pendar neon di sekeliling border.

---

## 2. Design Tokens & Palet Warna

Mengapa n8n, Linear, dan Stripe terlihat profesional? Mereka memakai **kanvas terang dengan kontras bersih**, bukan latar hitam pekat bertabur gradien ungu-cyan.

### 2.1 Token Tema Terang (Default)

```css
:root {
  /* Surface */
  --bg-canvas:  #f8fafc;   /* alternatif: #f1f5f9 */
  --bg-surface: #ffffff;   /* kartu, node, panel */
  --bg-subtle:  #f1f5f9;   /* hover baris, header tabel */

  /* Dot grid kanvas */
  --grid-dot:  #cbd5e1;    /* alternatif: #e2e8f0 */
  --grid-size: 20px;

  /* Border */
  --border:        #e2e8f0;
  --border-strong: #cbd5e1;

  /* Teks */
  --text-primary:   #0f172a; /* slate-900 */
  --text-secondary: #64748b; /* slate-500 */

  /* Aksen (pilih SATU) */
  --accent: #4f46e5;       /* alternatif: #059669, #2563eb */

  /* Status */
  --success: #059669;
  --warning: #d97706;
  --danger:  #dc2626;

  /* Radius */
  --radius-card:    6px;
  --radius-control: 4px;
  --radius-badge:   4px;
  --radius-node:    5px;

  /* Shadow (sangat tipis, hanya untuk node/elemen melayang) */
  --shadow-node: 0 1px 3px rgba(0, 0, 0, 0.05);
}
```

Latar kanvas dengan dot grid:

```css
.canvas {
  background-color: var(--bg-canvas);
  background-image: radial-gradient(var(--grid-dot) 1px, transparent 1px);
  background-size: var(--grid-size) var(--grid-size);
}
```

### 2.2 Token Tema Gelap (Hanya Jika Diminta)

```css
[data-theme="dark"] {
  --bg-canvas:  #09090b;
  --bg-surface: #18181b;
  --border:     #27272a;
  --border-strong: #3f3f46;
  --text-primary:   #f4f4f5;
  --text-secondary: #a1a1aa;
}
```

* Gunakan matte obsidian/zinc.
* ❌ **Dilarang keras** latar hitam kebiruan pekat ala AI crypto (`#080c14`) yang dipadukan border ungu/cyan neon.

### 2.3 Aturan Aksen

* Pilih **1 warna aksen solid**: Indigo `#4f46e5`, Emerald `#059669`, atau Slate Blue `#2563eb`.
* Aksen untuk elemen fungsional: tombol utama, link, fokus, progress.
* ❌ Dilarang gradien ungu→cyan atau ungu→pink pada tombol dan background.
* Warna status hanya untuk status, bukan dekorasi.

---

## 3. Komponen Dasar

### 3.1 Tombol

| Varian | Latar | Teks | Border |
|---|---|---|---|
| **Primary** | `--accent` | `#ffffff` | tidak ada |
| **Secondary** | `--bg-surface` | `--text-primary` | `--border-strong` |
| **Ghost** | transparan | `--text-secondary` | tidak ada |
| **Danger** | `--bg-surface` | `--danger` | `--danger` @ 40% |

* Persegi panjang rapi, radius `4px`–`6px`, tinggi `36px`, padding horizontal `14px`.
* Wajib ada state: default, hover, fokus, disabled, loading.
* Label tombol berupa teks lugas, tanpa emoji.

### 3.2 Kartu & Panel

* Latar `--bg-surface`, border `1px solid var(--border)`, radius `6px`.
* Hover (jika interaktif): border naik ke `--border-strong`.
* Tanpa bayangan tebal. Shadow hanya untuk elemen melayang.

### 3.3 Input & Form

* Radius `4px`, border `1px solid var(--border)`, tinggi `36px`.
* Fokus: border `--accent` + ring tipis `0 0 0 3px` aksen @ 15%.
* Label selalu terlihat di atas field. Pesan error di bawah field, disertai ikon, tidak hanya warna.

### 3.4 Badge, Tag, Status

* Radius `3px`–`4px`, tinggi `20–22px`, font 12px weight 500.
* Netral: latar `--bg-subtle`, border `--border`, teks `--text-secondary`.
* Status: latar warna status @ 10%, teks warna status.

---

## 4. Node & Alur Kerja (Gaya n8n)

Untuk aplikasi otomatisasi alur, diagram, atau kanvas multi-agent.

### 4.1 Node Utama
* Kotak persegi panjang putih bersih, radius `5px`.
* Border `1px solid #e2e8f0`.
* Shadow halus: `box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05)`.

### 4.2 Port Konektor (In / Out)
* Berbentuk **dot** atau **diamond** kecil `6px`–`8px`.
* Masukan di tepi kiri, keluaran di tepi kanan.
* Warna netral `#64748b`, berubah warna saat terhubung.

### 4.3 Sub-Node & Satelit (Tools, Memory, Model)
* Jangan ditumpuk di dalam kartu utama.
* **Gantung rapi di bawah node utama**, seperti ikon AI model, memory, dan tools di n8n.
* Hubungkan dengan garis putus-putus tipis vertikal:

```css
stroke-dasharray: 4 3;
stroke: #cbd5e1;
```

### 4.4 Kabel Koneksi
* Kurva Bezier abu-abu tipis netral:

```css
stroke: #94a3b8;
stroke-width: 1.5px;
fill: none;
```

* ❌ Tanpa animasi neon berputar. Cukup panah atau dot arah yang minimalis.

---

## 5. Tipografi & Ikonografi

### 5.1 Font

| Peran | Stack |
|---|---|
| Sans (utama) | `"Inter", "Plus Jakarta Sans", system-ui, sans-serif` |
| Mono | `"JetBrains Mono", "Fira Code", ui-monospace, monospace` |

* Mono **hanya** untuk data teknis, kode, variabel, JSON.
* ❌ Dilarang font mono untuk judul/heading marketing.

### 5.2 Skala

| Peran | Ukuran | Weight |
|---|---|---|
| H1 | 32px | 600 |
| H2 | 24px | 600 |
| H3 | 18px | 600 |
| Body | 14–15px | 400 |
| Caption / label | 12–13px | 500 |

* `line-height: 1.6` untuk body, `1.2–1.3` untuk judul.
* Judul → `--text-primary`, deskripsi → `--text-secondary`.

### 5.3 Ikon
* Gunakan SVG semantik sederhana: **Lucide, Tabler, atau Heroicons**.
* Stroke seragam `1.5px`–`1.75px`, monokrom mengikuti warna teks.

### 5.4 Larangan Emoji & Icon Prefix Slop

❌ **Dilarang keras** emoji hiasan (🚀 🔥 ✨ 🧠) atau emoji warna-warni (✏️ 📅 ☘️ 🛡️ 💾 ⚙️ ❌ ➕ 🗑️) sebagai awalan teks pada:

| Lokasi | ❌ Salah | ✅ Benar |
|---|---|---|
| Judul modal / halaman | `✏️ Edit Data` | `Edit Data` |
| Sub-heading, fieldset, legend | `📅 Periode Kontrol` | `Periode Kontrol` |
| Tombol aksi / CTA | `💾 Simpan Konfigurasi` | `Simpan Konfigurasi` |
| Header tabel, tab, item dropdown | emoji apa pun | teks saja |

**Prinsip Typography-First:** jika teks sudah jelas, jangan dipaksa menambah ikon di setiap baris. Bila ikon benar-benar fungsional, pakai SVG line monokrom, **bukan** emoji bawaan sistem operasi.

---

## 6. Spacing & Layout

* **Grid 4px.** Gunakan kelipatan `4 · 8 · 12 · 16 · 24 · 32 · 48`.
* Padding kartu `16px` (padat) atau `24px` (standar).
* Jarak antar-section minimal `48px`.
* Lebar konten maksimum `1200px`, teks bacaan `65ch`.
* Rapat di dalam grup, lega di antar-grup.

---

## 7. Standar Kode & Arsitektur

### 7.1 Laravel / PHP

**Gaya & struktur**
* Kode PSR-12 bersih. Hapus komentar redundan yang hanya mengulang nama fungsi.
* ❌ Dilarang DocBlock/PHPDoc boilerplate yang hanya memparafrase nama fungsi atau mengulang tipe data (contoh: `/** Get all setup menus... @return Collection */`). Gunakan native type hint (PHP 8+). DocBlock **hanya** untuk tipe generik kompleks static analysis (PHPStan/Psalm), tanpa kalimat deskripsi hampa.
* **Skinny Controller:** validasi di Form Request, logika bisnis di Action Class / Service Layer.
* **Guard Clauses / Early Return**, kedalaman indentasi logika maksimal 2 tingkat.

**Data & keamanan**
* Response publik wajib dibungkus **API Resource** (`JsonResource`) atau DTO. ❌ Dilarang mengembalikan Model Eloquent mentah ke JSON client.
* ❌ Dilarang `protected $guarded = []`. Deklarasikan `$fillable` secara eksplisit atau hanya passing `$request->validated()` (cegah Mass Assignment).
* **Data Master & Konfigurasi:** buat tabel database (Master / Lookup / Reference) untuk opsi, kategori, atau konfigurasi yang berpotensi dinamis, agar bisa dirawat tanpa redeploy. Hardcode (Backed Enum / Config) **hanya** untuk alur status tertutup (state machine) yang terikat percabangan logika kode.

**Migrasi**
```php
$table->foreignId('user_id')->constrained()->cascadeOnDelete();
$table->string('status')->index();
```
* Foreign key wajib `foreignId()->constrained()->cascadeOnDelete()`.
* Beri `->index()` pada kolom yang sering disaring/diurutkan (`status`, `slug`, `created_at`).

**View**
* Blade/Inertia memakai utilitas siku tegas: `rounded-sm` atau `rounded`, bukan `rounded-full`.

### 7.2 Flutter
* Widget memakai `RoundedRectangleBorder(borderRadius: BorderRadius.circular(4))`.
* Hindari `StadiumBorder` dan `BorderRadius.circular(30)` untuk kartu data.
* Gunakan `ThemeData` dengan `colorScheme` yang teruji kontrasnya via WCAG.

### 7.3 CSS / Tailwind
* Gunakan `border-radius: 4px` atau `6px`.
* Hindari `rounded-2xl`, `rounded-3xl`, `rounded-full`, kecuali avatar lingkaran.

### 7.4 URL & Routing (Clean / Semantic URLs)

| | ❌ Dilarang | ✅ Benar |
|---|---|---|
| Identifier entitas | `?id=123` | `/users/{id}/edit` |
| Halaman | `?page=settings` | `/settings` |
| Aksi | `?action=delete` | `DELETE /users/{id}` |
| Artikel | `?article=5` | `/articles/{article:slug}` |

* Gunakan URL semantik RESTful dan slug.
* Query string (`?`) **hanya** untuk filter opsional, pencarian, dan paginasi (`?category=tech&page=2`).
* Seluruh parameter URL diproses via parameter binding (Prepared Statements / ORM) untuk proteksi dari SQL Injection dan IDOR.

---

## 8. Aturan untuk Agen AI

1. **Gunakan token, jangan hardcode.** Warna, radius, dan spacing berasal dari bagian 2 dan 6.
2. **Default terang.** Mode gelap hanya jika diminta eksplisit.
3. **Siku dulu.** Bila ragu antara dua radius, pilih yang lebih kecil.
4. **Satu aksen solid.** Tanpa gradien dekoratif.
5. **Teks lebih dulu daripada ikon.** Tanpa emoji di UI mana pun.
6. **Semua state wajib:** default, hover, fokus, disabled, loading, error, kosong.
7. **Kode bersih:** tanpa komentar yang mengulang nama fungsi, ikuti bagian 7.
8. **Verifikasi** dengan checklist bagian 9 sebelum menyatakan selesai.

**Prompt ringkas untuk memulai fitur baru:**

> Terapkan aturan `slop-ai-indo.md` dan `DESIGN.md`: gunakan tampilan human-crafted gaya n8n (kanvas terang bersih, sudut siku tegas 4–6px, tanpa tombol kapsul, tanpa gradien neon AI, dan kode bersih tanpa komentar sampah).

---

## 9. Checklist Cepat

### ✅ Lakukan
- [ ] Kanvas `#f8fafc` dengan dot grid, kartu putih solid
- [ ] Border hairline `1px` di semua kontainer
- [ ] Radius `4px`–`6px` di semua kartu, tombol, input
- [ ] Teks `#0f172a` untuk judul, `#64748b` untuk sekunder
- [ ] Tepat satu warna aksen solid
- [ ] Ikon SVG line monokrom (Lucide/Tabler/Heroicons)
- [ ] URL semantik RESTful dengan slug
- [ ] `$fillable` eksplisit dan API Resource di Laravel

### ❌ Hindari
- [ ] Tombol/badge pill atau `rounded-full` (selain avatar)
- [ ] Gradien ungu-cyan / ungu-pink
- [ ] Neon glow, animasi kabel berputar
- [ ] Latar hitam kebiruan `#080c14` + border neon
- [ ] Emoji sebagai prefix judul, tombol, header, atau tab
- [ ] DocBlock yang hanya mengulang nama fungsi
- [ ] `?id=`, `?page=`, `?action=` untuk routing
- [ ] `protected $guarded = []` dan Model Eloquent mentah di JSON

---

*Preset: Human-Crafted (Light Enterprise) · Versi 1.1*