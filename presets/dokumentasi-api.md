# DESIGN.md — Developer Tooling & Dokumentasi API

> **Referensi gaya:** Tailwind Docs · Cloudflare Docs · Prisma Docs · Stripe API Reference
> **Satu kalimat:** Tiga kolom, blok kode presisi, navigasi yang selalu terlihat, dan nol dekorasi yang tidak membantu pembaca.

Dokumen ini memandu agen AI dan developer membangun **portal dokumentasi**, **halaman API reference**, dan **antarmuka devtools** yang rapi, cepat dipindai, dan bebas dekorasi berlebihan.

---

## Daftar Isi

1. [Prinsip Inti](#1-prinsip-inti)
2. [Design Tokens](#2-design-tokens)
3. [Tata Letak Three-Pane](#3-tata-letak-three-pane)
4. [Geometri](#4-geometri)
5. [Tipografi](#5-tipografi)
6. [Blok Kode & Syntax Highlighting](#6-blok-kode--syntax-highlighting)
7. [Callout & Komponen Dokumen](#7-callout--komponen-dokumen)
8. [API Reference (Split-Screen)](#8-api-reference-split-screen)
9. [Pencarian & Interaksi](#9-pencarian--interaksi)
10. [Responsif](#10-responsif)
11. [Aksesibilitas](#11-aksesibilitas)
12. [Aturan untuk Agen AI](#12-aturan-untuk-agen-ai)
13. [Checklist Cepat](#13-checklist-cepat)

---

## 1. Prinsip Inti

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Keterbacaan di atas estetika** | Pengguna datang untuk menyelesaikan masalah, bukan mengagumi desain. |
| 2 | **Mudah dipindai** | Heading jelas, paragraf pendek, kode menonjol dari teks. |
| 3 | **Navigasi selalu terlihat** | Pengguna tahu posisinya di dokumentasi setiap saat. |
| 4 | **Light dan dark setara** | Keduanya wajib didukung dengan kualitas yang sama. |
| 5 | **Cepat** | Tidak ada animasi yang menunda pembaca mencapai informasi. |

---

## 2. Design Tokens

```css
:root {
  color-scheme: light;

  /* Surface */
  --bg-canvas:  #ffffff;
  --bg-sidebar: #f8fafc;
  --bg-code:    #f1f5f9;
  --bg-hover:   #f1f5f9;

  /* Border */
  --border:        #e2e8f0;
  --border-strong: #cbd5e1;

  /* Teks */
  --text-primary:   #0f172a;
  --text-secondary: #475569;
  --text-muted:     #64748b;

  /* Aksen & tautan (SATU aksen) */
  --accent:      #2563eb;
  --accent-soft: rgba(37, 99, 235, 0.08);

  /* Fungsional */
  --info:    #3b82f6;
  --warning: #f59e0b;
  --success: #10b981;
  --danger:  #ef4444;

  /* Layout */
  --header-h:  56px;
  --sidebar-w: 260px;
  --toc-w:     220px;
  --content-max: 720px;

  /* Motion */
  --ease: ease-out;
  --duration: 150ms;
}

[data-theme="dark"] {
  color-scheme: dark;

  --bg-canvas:  #0b0f19;
  --bg-sidebar: #070a11;
  --bg-code:    #0f172a;
  --bg-hover:   #111827;

  --border:        #1e293b;
  --border-strong: #334155;

  --text-primary:   #f1f5f9;
  --text-secondary: #94a3b8;
  --text-muted:     #7b8ba3; /* dinaikkan dari #64748b agar lolos kontras AA */

  --accent:      #60a5fa;
  --accent-soft: rgba(96, 165, 250, 0.12);
}
```

Ikuti preferensi sistem bila pengguna belum memilih:

```css
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { /* salin token dark di sini */ }
}
```

---

## 3. Tata Letak Three-Pane

```
┌──────────────────────────────────────────────────────────────┐
│ Header global (56px, sticky)                                 │
├────────────┬───────────────────────────────────┬─────────────┤
│ Sidebar    │ Konten                            │ TOC         │
│ 260px      │ fluid, maks 720px                 │ 220px       │
│ sticky     │ 64ch–80ch                         │ sticky      │
└────────────┴───────────────────────────────────┴─────────────┘
```

| Kolom | Lebar | Perilaku |
|---|---|---|
| Sidebar kiri | `260px` (sticky) | Scroll independen, `top: var(--header-h)` |
| Konten tengah | fluid, maks `720px` | Teks `64ch–80ch`, padding `0 48px` |
| TOC kanan | `220px` (sticky) | Hanya muncul di layar ≥ `1280px` |

* **Lebar total maksimum:** `1440px`, di-center.
* **Halaman API reference:** konten tengah melebar dan terbagi dua (lihat bagian 8).

### 3.1 Header Global

* Tinggi `56px`, sticky, border-bottom hairline.
* Isi: logo, kolom pencarian (`Ctrl K`), versi dokumen, toggle tema.

### 3.2 Sidebar Kiri

* Font `13–14px`, weight 400.
* Judul grup `12px`, weight 600, uppercase opsional, warna `--text-muted`.
* **Item aktif:** garis aksen vertikal `2px` di kiri, teks `--accent`, weight 500. Alternatif: latar `--accent-soft` dengan radius `4px`.
* **Hover:** latar `--bg-hover`, teks `--text-primary`.
* Grup bisa dilipat dengan chevron `16px`. Tinggi item `32px`, indentasi level dua `12px`.

### 3.3 TOC Kanan ("Pada Halaman Ini")

* Judul `12px` weight 600. Daftar `13px`, indentasi `h3` sebesar `12px`.
* Item aktif mengikuti posisi scroll (Intersection Observer): teks `--text-primary` + garis kiri `--accent`.
* Item tidak aktif: `--text-muted`.

---

## 4. Geometri

| Elemen | Radius |
|---|---|
| Panel, input, kontainer kode | `6px` |
| Modal pencarian | `8px` |
| Badge, KBD, tag kecil | `3px–4px` |
| Tombol | `6px` (**dilarang** pill / bulat balon) |

* **Border:** selalu `1px solid var(--border)`.
* **Bayangan:** hindari, kecuali dropdown dan modal pencarian.
  * Light: `0 8px 24px rgba(0, 0, 0, 0.15)`
  * Dark: `0 8px 24px rgba(0, 0, 0, 0.5)`

---

## 5. Tipografi

| Peran | Stack |
|---|---|
| Sans | `"Inter", "Geist Sans", system-ui, sans-serif` |
| Mono | `"JetBrains Mono", "Fira Code", "Geist Mono", ui-monospace, monospace` |

Ligatur hanya aktif di blok kode.

| Peran | Ukuran | Weight | Catatan |
|---|---|---|---|
| H1 | 36px | 700 | `letter-spacing: -0.02em`, satu per halaman |
| H2 | 24px | 600 | margin atas `48px`, border-bottom opsional |
| H3 | 18px | 600 | margin atas `32px` |
| Body | 16px | 400 | `line-height: 1.75` |
| Sidebar / TOC | 13–14px | 400–500 | |
| Inline code | 0.875em | 500 | latar `--bg-code`, border hairline, padding `2px 6px`, radius `4px` |

**Aturan**
* Heading punya anchor link `#` yang muncul saat hover (warna `--text-muted`).
* Tautan di konten: warna `--accent`, underline tipis, `text-underline-offset: 3px`.
* ❌ Dilarang gradien teks warna-warni pada judul teknis.

---

## 6. Blok Kode & Syntax Highlighting

### 6.1 Kontainer

* Latar `--bg-code`, border `1px solid var(--border-strong)`, radius `6px`, padding `14–16px`.
* Font `13–14px`, `line-height: 1.65`.
* Scroll horizontal **di dalam** kontainer. Jangan di-wrap.
* **Header blok (opsional):** nama berkas (contoh `schema.prisma`) atau bahasa di kiri, tombol salin di kanan, dipisah border-bottom hairline.

### 6.2 Tombol Salin

* Pojok kanan atas, `28px`, ikon `16px`.
* Muncul saat hover blok, **selalu tampak** di perangkat sentuh.
* Setelah klik: ikon menjadi centang dan label "Tersalin" selama `2s`, transisi `150ms`.
* Wajib `aria-label="Salin kode"` dan `aria-live="polite"` untuk status.

### 6.3 Tab Kode

* Untuk varian bahasa atau package manager (`npm`, `pnpm`, `yarn`, `bun`).
* Tab aktif: `border-bottom: 2px solid var(--accent)`, teks `--text-primary`.
* Pilihan pengguna diingat lintas halaman (`localStorage`).

### 6.4 Fitur Blok

| Fitur | Spesifikasi |
|---|---|
| **Line highlight** | Latar `--accent-soft` + border kiri `2px solid var(--accent)` |
| **Diff** | Tambah `rgba(16,185,129,0.12)`, hapus `rgba(239,68,68,0.12)`. Awalan `+` / `-` tetap tampil agar tidak bergantung warna |
| **Nomor baris** | Hanya untuk blok panjang atau yang dirujuk. `--text-muted`, tidak bisa diseleksi |

### 6.5 Palet Syntax

| Token | Dark | Light |
|---|---|---|
| Keyword | `#c4b5fd` | `#7c3aed` |
| String | `#86efac` | `#15803d` |
| Function | `#7dd3fc` | `#0369a1` |
| Number / konstanta | `#fdba74` | `#c2410c` |
| Komentar (italic) | `#8190a6` | `#596579` |
| Properti / variabel | `#e2e8f0` | `#0f172a` |
| Operator / tanda baca | `#94a3b8` | `#64748b` |

* Maksimal **5–6 warna** per blok. Jangan membuat pelangi.
* Warna komentar dinaikkan dari versi sebelumnya agar kontrasnya memenuhi AA di atas `--bg-code`.

### 6.6 Badge KBD

```html
<kbd>Ctrl</kbd> + <kbd>K</kbd>
```

* Radius `3px`, padding `2px 6px`, font mono `11–12px`, weight 500.
* **Light:** latar `#f1f5f9`, border `1px solid #cbd5e1`, `border-bottom: 2px` untuk kesan tombol.
* **Dark:** latar `#1e293b`, border `1px solid #334155`.
* Kombinasi ditulis terpisah per tombol. Tampilkan `⌘` untuk macOS dan `Ctrl` untuk sistem lain.

---

## 7. Callout & Komponen Dokumen

### 7.1 Callout

Struktur: border kiri `3px`, radius `0 6px 6px 0`, padding `12px 16px`, judul `14px` weight 600, isi `14px`.

| Tipe | Border kiri | Latar light | Latar dark |
|---|---|---|---|
| Info | `#3b82f6` | `#eff6ff` | `rgba(59,130,246,0.1)` |
| Warning | `#f59e0b` | `#fffbeb` | `rgba(245,158,11,0.1)` |
| Tip / Solusi | `#10b981` | `#f0fdf4` | `rgba(16,185,129,0.1)` |
| Danger | `#ef4444` | `#fef2f2` | `rgba(239,68,68,0.1)` |

* Setiap callout **wajib punya judul teks** ("Catatan", "Peringatan", dst.), bukan hanya warna.
* Ikon fungsional sederhana (info, segitiga, centang) `16px`.
* ❌ Dilarang ikon sparkle atau "sihir".

### 7.2 Komponen Lain

| Komponen | Spesifikasi |
|---|---|
| **Breadcrumb** | `13px`, pemisah `/`, item terakhir `--text-primary` |
| **Pager** | Dua kartu "Sebelumnya / Berikutnya" di akhir halaman, border hairline, label `12px` di atas judul halaman |
| **Meta halaman** | Tautan "Edit halaman ini" dan tanggal pembaruan di kaki konten, `13px`, `--text-muted` |
| **Tabel** | Header `12px` (uppercase opsional) `--text-secondary`; pemisah baris border-bottom hairline; scroll horizontal di layar sempit |
| **Stepper** | Angka dalam lingkaran `24px` bergaris hairline, dihubungkan garis vertikal `1px` |

---

## 8. API Reference (Split-Screen)

```
┌──────────────────────────────┬─────────────────────────────┐
│ Deskripsi endpoint           │ Contoh kode (sticky)        │
│ Parameter                    │ Request  [curl | JS | PHP]  │
│ Respons                      │ Response                    │
└──────────────────────────────┴─────────────────────────────┘
```

* **Kiri:** penjelasan endpoint, parameter, respons.
* **Kanan:** `sticky`, latar `--bg-code`, berisi request dan response. Pilihan bahasa lewat tab.

### 8.1 Method Badge

Font mono `11px`, weight 600, radius `4px`, padding `2px 8px`.

| Method | Teks | Latar (dark) |
|---|---|---|
| GET | `#34d399` | `rgba(16,185,129,0.12)` |
| POST | `#60a5fa` | `rgba(59,130,246,0.12)` |
| PUT / PATCH | `#fbbf24` | `rgba(245,158,11,0.12)` |
| DELETE | `#f87171` | `rgba(239,68,68,0.12)` |

> Di tema terang, gelapkan warna teks badge (misalnya `#047857`, `#1d4ed8`, `#b45309`, `#b91c1c`) agar tetap memenuhi kontras.

### 8.2 Elemen Lain

* **Path endpoint:** font mono. Parameter dinamis (`{id}`) berwarna `--accent`.
* **Tabel parameter:** kolom nama (mono), tipe (mono, `--text-muted`), wajib/opsional (badge kecil), deskripsi.
* **Kode status respons:** `2xx` hijau, `4xx` kuning, `5xx` merah. Selalu disertai angka **dan** teks (`200 OK`, `404 Not Found`).

---

## 9. Pencarian & Interaksi

| Aspek | Spesifikasi |
|---|---|
| **Trigger** | Kolom di header (tinggi `36px`, radius `6px`) dengan `<kbd>⌘ K</kbd>` di kanan |
| **Modal** | Lebar `640px`, radius `8px`, hasil dikelompokkan per bagian |
| **Keyboard** | Panah untuk navigasi, `Enter` untuk membuka, `Esc` untuk menutup |
| **Transisi** | `150ms ease-out` pada warna, border, background saja |
| **Fokus** | `outline: 2px solid var(--accent); outline-offset: 2px`. Jangan dihapus |
| **Scroll anchor** | `scroll-margin-top: calc(var(--header-h) + 16px)` agar heading tidak tertutup header |

Hormati `prefers-reduced-motion` dan `prefers-color-scheme`:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## 10. Responsif

| Breakpoint | Perilaku |
|---|---|
| ≥ 1280px | Tiga kolom penuh |
| 1024–1279px | TOC kanan disembunyikan, diganti dropdown "Pada halaman ini" di atas konten |
| 768–1023px | Sidebar menjadi drawer lewat tombol menu |
| < 768px | Satu kolom. Contoh kode API tampil **di bawah** deskripsi |

* Target sentuh minimal `40px` di mobile.
* Blok kode dan tabel scroll horizontal di kontainernya sendiri. **Halaman tidak boleh scroll menyamping.**

---

## 11. Aksesibilitas

* Kontras teks minimal WCAG AA (`4.5:1`), **termasuk** warna syntax dan komentar kode.
* Struktur heading berurutan (jangan melompat dari h2 ke h4).
* Sidebar memakai `<nav aria-label="Dokumentasi">`. Item aktif memakai `aria-current="page"`.
* Informasi tidak boleh bergantung pada warna saja (diff, status, method badge).
* Tombol salin dan semua kontrol dapat dijangkau keyboard.
* Sediakan tautan **"Lewati ke konten"** di awal halaman.

---

## 12. Aturan untuk Agen AI

1. **Gunakan token**, bukan nilai hardcode.
2. **Bangun light dan dark sekaligus**, jangan salah satu saja.
3. **Prioritaskan pembaca:** konten dulu, dekorasi tidak ada.
4. **Setiap blok kode** wajib punya tombol salin, dan blok yang merujuk berkas wajib punya nama berkas.
5. **Callout wajib berjudul.** Status wajib punya teks selain warna.
6. **Maksimal 6 warna syntax** dan satu warna aksen.
7. **Pastikan** sidebar, TOC, dan pencarian berfungsi dengan keyboard sebelum menyatakan selesai.
8. **Verifikasi** dengan checklist bagian 13.

---

## 13. Checklist Cepat

### ✅ Lakukan
- [ ] Tiga kolom: sidebar, konten (maks `720px`), TOC
- [ ] TOC mengikuti posisi scroll
- [ ] Tombol salin di setiap blok kode
- [ ] `<kbd>` untuk semua shortcut
- [ ] Callout dengan judul teks
- [ ] Pencarian `Ctrl/⌘ K`
- [ ] Light dan dark berkualitas setara
- [ ] Anchor link pada heading

### ❌ Hindari
- [ ] Ikon sparkle / sihir
- [ ] Pendaran neon
- [ ] Gradien teks pada judul teknis
- [ ] Tombol pill dan sudut bulat balon
- [ ] Blok kode yang di-wrap paksa
- [ ] Lebih dari 6 hue syntax
- [ ] Informasi yang hanya dibedakan lewat warna
- [ ] Halaman yang scroll menyamping di mobile

---

*Preset: Developer Tooling & API Docs · Versi 1.1*