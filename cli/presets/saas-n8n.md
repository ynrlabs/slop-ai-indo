# DESIGN.md — Enterprise SaaS

> **Referensi gaya:** n8n · Linear · Stripe · Notion
> **Satu kalimat:** Kanvas terang bersih, sudut presisi 3–6px, satu aksen, dan hierarki padat yang terasa dikerjakan desainer manusia.

Dokumen ini memandu agen AI dan developer membangun **antarmuka aplikasi SaaS kelas enterprise**: dashboard, tabel data, formulir, pengaturan, dan kanvas workflow. Hasilnya harus terstruktur, padat informasi, dan *human-crafted*.

---

## Daftar Isi

1. [Prinsip Inti](#1-prinsip-inti)
2. [Design Tokens](#2-design-tokens)
3. [Geometri: Aturan Sudut Tegas](#3-geometri-aturan-sudut-tegas)
4. [Palet Warna](#4-palet-warna)
5. [Tipografi & Ikon](#5-tipografi--ikon)
6. [Tata Letak Aplikasi](#6-tata-letak-aplikasi)
7. [Komponen Inti](#7-komponen-inti)
8. [Workflow UI (Node & Canvas)](#8-workflow-ui-node--canvas)
9. [State & Interaksi](#9-state--interaksi)
10. [Responsif](#10-responsif)
11. [Aksesibilitas](#11-aksesibilitas)
12. [Aturan untuk Agen AI](#12-aturan-untuk-agen-ai)
13. [Checklist Cepat](#13-checklist-cepat)

---

## 1. Prinsip Inti

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Presisi di atas dekorasi** | Grid, sudut, dan garis yang konsisten menciptakan kesan profesional. |
| 2 | **Padat tapi terbaca** | Banyak informasi tanpa terasa sesak. Gunakan hierarki, bukan warna. |
| 3 | **Satu aksen, banyak netral** | Aksen hanya untuk aksi utama dan status aktif. |
| 4 | **Konsistensi mutlak** | Komponen yang sama selalu terlihat dan berperilaku sama. |

---

## 2. Design Tokens

```css
:root {
  color-scheme: light;

  /* Surface */
  --bg-canvas:  #f8fafc;  /* alternatif: #f1f5f9 */
  --bg-surface: #ffffff;
  --bg-subtle:  #f1f5f9;  /* header tabel, hover item */
  --bg-hover:   #f8fafc;

  /* Border */
  --border:        #e2e8f0;
  --border-strong: #cbd5e1;  /* hover / fokus */

  /* Teks */
  --text-primary:   #0f172a;
  --text-secondary: #475569;  /* deskripsi, metadata */
  --text-muted:     #64748b;  /* placeholder, caption non-kritis */
  --text-disabled:  #94a3b8;  /* khusus elemen disabled (dikecualikan dari aturan kontras) */

  /* Aksen tunggal (pilih SATU) */
  --accent:       #4f46e5;  /* alternatif: #059669, #2563eb */
  --accent-hover: #4338ca;
  --accent-soft:  rgba(79, 70, 229, 0.08);

  /* Status: warna ikon, dot, border */
  --success: #059669;
  --warning: #d97706;
  --danger:  #dc2626;
  --info:    #2563eb;

  /* Status: warna TEKS (lolos kontras AA di atas tint 10%) */
  --success-text: #047857;
  --warning-text: #b45309;
  --danger-text:  #b91c1c;
  --info-text:    #1d4ed8;

  /* Radius */
  --radius-sm: 3px;  /* badge */
  --radius:    4px;  /* input, tombol */
  --radius-lg: 6px;  /* kartu, panel, modal */
  --radius-node: 5px;

  /* Bayangan */
  --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.05);   /* kartu, node */
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);  /* dropdown, popover */
  --shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.12); /* modal */

  /* Layout */
  --sidebar-w: 240px;
  --sidebar-w-compact: 56px;
  --header-h: 52px;

  /* Motion */
  --ease: ease-out;
  --duration: 150ms;
}
```

### Tema Gelap (Opsional, hanya bila diminta)

```css
[data-theme="dark"] {
  color-scheme: dark;

  --bg-canvas:  #09090b;
  --bg-surface: #18181b;
  --bg-subtle:  #1f1f23;
  --bg-hover:   #202024;

  --border:        #27272a;
  --border-strong: #3f3f46;

  --text-primary:   #f4f4f5;
  --text-secondary: #a1a1aa;
  --text-muted:     #8b8b94;
  --text-disabled:  #52525b;

  --accent:       #818cf8;
  --accent-hover: #a5b4fc;
  --accent-soft:  rgba(129, 140, 248, 0.14);

  --success-text: #34d399;
  --warning-text: #fbbf24;
  --danger-text:  #f87171;
  --info-text:    #60a5fa;
}
```

* ❌ Dilarang latar hitam kebiruan pekat (`#080c14`) dengan border ungu/cyan neon.

> **Perubahan dari versi sebelumnya:** `--text-secondary` dinaikkan ke `#475569` dan `--text-muted` ke `#64748b`, karena `#94a3b8` hanya ±2,6:1 di atas putih (di bawah AA). Warna lama dipertahankan sebagai `--text-disabled`.

---

## 3. Geometri: Aturan Sudut Tegas

Hindari pembulatan berlebihan. Aplikasi profesional mengutamakan keteraturan grid.

| Elemen | Radius | Catatan |
|---|---|---|
| Kartu, panel, modal | `6px` | Maksimal, jangan lebih |
| Node workflow | `5px` | |
| Tombol, input, select | `4px` | **Dilarang** pill / kapsul |
| Badge, status, tag | `3px` | Hindari badge oval |
| Avatar | `50%` | Satu-satunya pengecualian bulat |

* **Border:** `1px solid var(--border)`. Hover/fokus naik ke `--border-strong`.
* ❌ Dilarang `rounded-full` pada tombol, glow neon, dan border berpendar.
* **Bayangan:** `--shadow-sm` hanya pada kartu/node. `--shadow-md` dan `--shadow-lg` untuk elemen melayang.

---

## 4. Palet Warna

* **Kanvas:** `--bg-canvas`. Dot grid opsional (`#cbd5e1`, titik `1px`, jarak `20px`) **khusus** area canvas workflow.
* **Surface:** putih solid `#ffffff` untuk kartu, node, panel.
* **Aksen tunggal** untuk: tombol primer, tautan, item navigasi aktif, fokus, dan seleksi.
* **Status** (success, warning, danger, info) hanya untuk makna, bukan dekorasi.
* ❌ Dilarang gradien ungu-cyan atau ungu-pink pada latar dan tombol, dan lebih dari satu warna aksen.

---

## 5. Tipografi & Ikon

| Peran | Stack |
|---|---|
| Sans | `"Inter", "Geist", "Plus Jakarta Sans", system-ui, sans-serif` |
| Mono | `"JetBrains Mono", "Fira Code", ui-monospace, monospace` (hanya untuk kode, ID, variabel, JSON) |

| Peran | Ukuran | Weight | Catatan |
|---|---|---|---|
| Judul halaman | 24px | 600 | `letter-spacing: -0.01em` |
| Judul section | 16–18px | 600 | |
| Body / isi tabel | 14px | 400 | `line-height: 1.5` |
| Label form | 13px | 500 | `--text-primary` |
| Caption / metadata | 12px | 400 | `--text-secondary` |
| Angka (metrik, tabel) | 14px+ | 500 | `font-variant-numeric: tabular-nums` |

### Ikon

* SVG semantik (Lucide, Heroicons, Tabler), stroke seragam `1.5–1.75px`.
* Ukuran `16px` (inline) atau `20px` (navigasi).

### Larangan Emoji

❌ **Dilarang** emoji dekoratif atau warna-warni sebagai awalan teks.

| Lokasi | ❌ Salah | ✅ Benar |
|---|---|---|
| Tombol aksi | `💾 Simpan` | `Simpan` |
| Judul modal | `✏️ Edit Data` | `Edit Data` |
| Legend / header seksi formulir | `📅 Periode` | `Periode` |
| Navigasi | `🛡️ Keamanan` | `Keamanan` (ikon SVG bila perlu) |

Terapkan **Clean Typography-First**: bila teks sudah jelas, tidak perlu ikon di setiap baris.

---

## 6. Tata Letak Aplikasi

```
┌────────────┬───────────────────────────────────────────┐
│ Sidebar    │ Header (52px, sticky)                     │
│ 240px      ├───────────────────────────────────────────┤
│            │ Judul halaman        [Aksi utama]         │
│            │ Konten (maks 1280px, padding 24–32px)     │
└────────────┴───────────────────────────────────────────┘
```

| Area | Spesifikasi |
|---|---|
| Sidebar | `240px`, latar `--bg-surface`, border-right hairline. Mode ringkas `56px` (ikon saja) |
| Header | `48–56px`, sticky, border-bottom hairline |
| Konten | padding `24–32px`, lebar maksimum `1280px` (kecuali canvas) |
| Grid | basis `4px`; spasi `4 · 8 · 12 · 16 · 24 · 32` |

* **Item sidebar:** tinggi `32px`, font `14px`. Aktif: latar `--accent-soft`, teks `--accent`, weight 500. Hover: latar `--bg-subtle`.
* **Header halaman:** judul di kiri, aksi utama di kanan. Maksimal **satu tombol primer per layar**.
* **Breadcrumb:** `13px`, pemisah `/`.

---

## 7. Komponen Inti

### 7.1 Tombol (tinggi `32px` kecil, `36px` standar)

| Varian | Spesifikasi |
|---|---|
| **Primary** | Latar `--accent`, teks putih. Hover `--accent-hover` |
| **Secondary** | Latar putih, border `--border-strong`, teks `--text-primary`. Hover latar `--bg-subtle` |
| **Ghost** | Tanpa border, teks `--text-secondary`. Hover latar `--bg-subtle` |
| **Destructive** | Latar `--danger`, teks putih. **Wajib konfirmasi** untuk aksi permanen |

* Padding horizontal `12–14px`, ikon `16px` dengan jarak `6px`.
* Wajib ada state: hover, fokus, disabled, loading.

### 7.2 Input & Form

* Tinggi `36px`, radius `4px`, border `--border`, placeholder `--text-muted`.
* **Fokus:** border `--accent` + ring `0 0 0 3px var(--accent-soft)`.
* **Error:** border `--danger`, pesan `12px` di bawah field dengan ikon.
* Label **selalu di atas** field. ❌ Jangan memakai placeholder sebagai label.

### 7.3 Tabel

* Header `12px`, weight 500, `--text-secondary`, latar `--bg-subtle`.
* Tinggi baris `40–44px`, pemisah border-bottom hairline, hover baris `--bg-hover`.
* Angka rata kanan, teks rata kiri. Aksi baris di kolom terakhir (muncul saat hover atau menu `...`).
* Dukung: sortir, filter, seleksi baris (checkbox), paginasi di kaki tabel.

### 7.4 Badge & Status

* Radius `3px`, padding `2px 8px`, font `12px` weight 500.
* **Gaya lembut:** latar tint 10% dari warna status, teks memakai token `*-text`.
* Dot status `6px` bersama teks. Warna tidak boleh jadi satu-satunya penanda.

### 7.5 Kartu

* Latar putih, border `--border`, radius `6px`, padding `16px` (padat) atau `24px`.
* Hover (jika interaktif): border `--border-strong`. Tanpa efek angkat besar.

### 7.6 Modal & Popover

* **Modal:** lebar `480–640px`, radius `6px`, `--shadow-lg`, overlay `rgba(15, 23, 42, 0.4)`. Susunan header → isi → footer, aksi di kanan.
* **Dropdown / popover:** `--shadow-md`, radius `6px`, item tinggi `32px`.

### 7.7 Tab

* Tab aktif: garis bawah `2px solid var(--accent)`. ❌ Tanpa latar pill.

### 7.8 Toast

* Pojok kanan bawah, lebar `360px`, radius `6px`, border hairline, ikon status di kiri.
* Hilang otomatis setelah `4–6s`. Pembaruan memakai `aria-live`.

### 7.9 Empty State

* Ikon `20px` abu-abu, judul `16px`, deskripsi satu kalimat, satu tombol aksi.
* ❌ Tanpa ilustrasi berlebihan.

### 7.10 Skeleton Loading

* Blok `--bg-subtle` dengan denyut halus. Hindari spinner layar penuh.

---

## 8. Workflow UI (Node & Canvas)

### 8.1 Canvas

* Latar `--bg-canvas` dengan dot grid `#cbd5e1` setiap `20px`.
* Zoom `25%–200%`, pan dengan drag.

### 8.2 Node Utama

* Putih, border `--border`, radius `5px`, `--shadow-sm`, lebar `220–280px`, padding `12px`.
* **Struktur:** ikon `20px` di kiri · judul `14px` weight 500 · subjudul `12px` `--text-secondary`.
* **Terpilih:** border `--accent` + ring `0 0 0 3px var(--accent-soft)`. **Hover:** border `--border-strong`.
* **Status eksekusi:** dot/ikon kecil di pojok (sukses hijau, error merah, berjalan biru), selalu dengan tooltip teks.

### 8.3 Port & Konektor

| Elemen | Spesifikasi |
|---|---|
| **Port (handle)** | Lingkaran `8px`, latar putih, border `1.5px solid #94a3b8`. Hover berubah ke `--accent` |
| **Konektor** | Kurva Bezier `stroke: #94a3b8; stroke-width: 1.5px; fill: none`. Hover/terpilih `--accent` |
| **Ujung** | Panah kecil. Label opsional `11px` di tengah garis |

### 8.4 Sub-Node (Satelit)

* Menggantung **di bawah** node utama, bukan ditumpuk di dalamnya.
* Dihubungkan garis putus-putus vertikal: `stroke-dasharray: 4 3`.
* Ukuran lebih kecil: `160–200px`.

### 8.5 Panel & Toolbar

* **Panel properti:** kanan `320–400px` saat node dipilih, dengan tab (Parameter, Pengaturan, Output) dan blok JSON mono.
* **Toolbar canvas:** melayang di bawah/kiri, radius `6px`, border hairline: zoom, fit view, undo/redo.
* **Mini-map** opsional di pojok kanan bawah, radius `4px`.

---

## 9. State & Interaksi

* **Transisi:** `120–150ms ease-out` pada warna, border, dan latar saja. Tanpa bounce atau animasi dekoratif.
* **Fokus keyboard:** `outline: 2px solid var(--accent); outline-offset: 2px`. Jangan dihapus.
* **Disabled:** opasitas `0.5`, `cursor: not-allowed`, teks memakai `--text-disabled`.
* **Command palette** (`Ctrl K`): modal `560px`, radius `6px`, dikelompokkan per kategori, dengan `<kbd>` (radius `3px`, mono `11px`).
* **Shortcut** ditampilkan di tooltip dan menu. Tooltip muncul setelah `400ms`.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 10. Responsif

| Breakpoint | Perilaku |
|---|---|
| ≥ 1280px | Sidebar penuh, panel properti berdampingan |
| 1024–1279px | Sidebar ringkas (ikon), panel properti melayang |
| 768–1023px | Sidebar menjadi drawer |
| < 768px | Satu kolom, tabel scroll horizontal, canvas workflow mode lihat saja |

* Target sentuh minimal `40px` pada perangkat sentuh.
* Halaman tidak boleh scroll menyamping. Tabel dan kode scroll di kontainernya sendiri.

---

## 11. Aksesibilitas

* Kontras teks minimal WCAG AA (`4.5:1`). Token teks di bagian 2 sudah disesuaikan.
* Semua kontrol dapat dioperasikan lewat keyboard, dengan urutan tab logis.
* Ikon-saja wajib punya `aria-label`. Status tidak bergantung pada warna semata.
* Gunakan `aria-current="page"` pada navigasi aktif dan `aria-live` untuk toast.
* Node dan konektor di canvas dapat dipilih dan dipindah dengan keyboard.

---

## 12. Aturan untuk Agen AI

1. **Gunakan token**, termasuk `*-text` untuk teks status. Jangan hardcode.
2. **Terang dulu.** Mode gelap hanya jika diminta.
3. **Siku dulu.** Bila ragu antara dua radius, pilih yang lebih kecil.
4. **Satu aksen, satu tombol primer per layar.**
5. **Teks lebih dulu daripada ikon.** Tanpa emoji di UI mana pun.
6. **Semua state wajib:** default, hover, fokus, disabled, loading, error, kosong.
7. **Angka selalu `tabular-nums`** dan rata kanan di tabel.
8. **Verifikasi** dengan checklist bagian 13.

---

## 13. Checklist Cepat

### ✅ Lakukan
- [ ] Kanvas `#f8fafc`, surface putih solid
- [ ] Sudut `3–6px`, border hairline `1px`
- [ ] Satu aksen
- [ ] Ikon stroke seragam
- [ ] Angka `tabular-nums`
- [ ] Satu tombol primer per layar
- [ ] Label form di atas field
- [ ] Badge status berteks + dot

### ❌ Hindari
- [ ] Tombol pill dan `rounded-full` selain avatar
- [ ] Glow neon dan border berpendar
- [ ] Gradien ungu-cyan / ungu-pink
- [ ] Emoji dekoratif
- [ ] Bayangan tebal
- [ ] Lebih dari satu warna aksen
- [ ] Status yang hanya dibedakan warna
- [ ] Placeholder sebagai pengganti label

---

*Preset: Enterprise SaaS · Versi 1.1*