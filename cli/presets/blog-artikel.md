# DESIGN.md — Editorial & Content

> **Referensi gaya:** Substack · Stripe Press · ReadCV
> **Satu kalimat:** Kanvas krem hangat, tipografi serif kelas atas, ruang kosong lapang, dan tulisan sebagai pusat segalanya.

Dokumen ini memandu agen AI dan developer membangun **antarmuka berbasis konten dan publikasi**: blog, newsletter, majalah digital, esai panjang, dan situs penerbit. Hasilnya harus anggun, humanis, dan berwibawa.

---

## Daftar Isi

1. [Prinsip Inti](#1-prinsip-inti)
2. [Design Tokens](#2-design-tokens)
3. [Tipografi](#3-tipografi)
4. [Palet Warna](#4-palet-warna)
5. [Geometri & Finishing](#5-geometri--finishing)
6. [Tata Letak](#6-tata-letak)
7. [Komponen Editorial](#7-komponen-editorial)
8. [Motion & Interaksi](#8-motion--interaksi)
9. [Responsif](#9-responsif)
10. [Aksesibilitas](#10-aksesibilitas)
11. [Aturan untuk Agen AI](#11-aturan-untuk-agen-ai)
12. [Checklist Cepat](#12-checklist-cepat)

---

## 1. Prinsip Inti

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Tulisan adalah antarmuka** | Setiap keputusan desain melayani kenyamanan membaca, bukan dekorasi. |
| 2 | **Hierarki dari tipografi** | Skala ukuran, weight, dan spasi. Bukan warna-warni. |
| 3 | **Ruang kosong adalah fitur** | Margin lapang memberi kesan tenang dan berwibawa. |
| 4 | **Terasa seperti buku cetak** | Hangat, tenang, dan tahan lama. Bukan dashboard SaaS. |

---

## 2. Design Tokens

```css
:root {
  color-scheme: light;

  /* Surface */
  --bg-canvas: #fcfbf9;  /* krem hangat */
  --bg-panel:  #f1efe9;  /* kutipan, kode, kotak catatan */
  --bg-hover:  #f6f4ef;

  /* Border */
  --border:        #e7e5df;
  --border-strong: #d6d3cb;

  /* Tinta */
  --ink-primary:   #1c1917; /* stone-900 */
  --ink-secondary: #57534e; /* stone-600 */
  --ink-muted:     #78716c; /* stone-500 · caption, metadata */

  /* Aksen tunggal (pilih SATU) */
  --accent:       #c2410c; /* terracotta · alternatif: #4d7c0f olive, #1e3a8a navy */
  --accent-hover: #9a3412;
  --selection:    rgba(194, 65, 12, 0.15);

  /* Font */
  --font-serif: "Newsreader", "Lora", "Charter", Georgia, serif;
  --font-sans:  "Inter", "Source Sans Pro", system-ui, sans-serif;
  --font-mono:  "JetBrains Mono", ui-monospace, monospace;

  /* Layout */
  --measure:     680px;
  --measure-wide: 960px;
  --header-h:     64px;

  /* Motion */
  --ease: ease;
  --duration: 150ms;
}

[data-theme="dark"] {
  color-scheme: dark;

  --bg-canvas: #1a1816;  /* arang hangat, bukan hitam murni */
  --bg-panel:  #232019;
  --bg-hover:  #201e1a;

  --border:        #35312b;
  --border-strong: #4a453d;

  --ink-primary:   #f5f2ec;
  --ink-secondary: #b8b2a7;
  --ink-muted:     #8f897e;

  --accent:       #e8825a;
  --accent-hover: #f0a07f;
  --selection:    rgba(232, 130, 90, 0.25);
}

::selection { background: var(--selection); }
```

---

## 3. Tipografi

### 3.1 Font

| Peran | Pilihan |
|---|---|
| **Heading** | Serif berkarakter: `Newsreader`, `Lora`, `Merriweather`, atau `Charter` |
| **Body** | Sans humanis: `Inter`, `Source Sans Pro`, `system-ui`. Alternatif: body serif untuk esai panjang bergaya buku |
| **Mono** | Hanya untuk potongan kode atau data, tidak untuk dekorasi |

### 3.2 Skala

| Peran | Font | Ukuran | Weight | Catatan |
|---|---|---|---|---|
| Judul artikel (H1) | Serif | 40–56px | 600 | `line-height: 1.1`, `letter-spacing: -0.02em` |
| Subjudul / deck | Serif | 20–24px | 400 | `--ink-secondary`, `line-height: 1.4` |
| H2 | Serif | 28–32px | 600 | margin atas `56px`, bawah `16px` |
| H3 | Serif | 22–24px | 600 | margin atas `40px` |
| Body | Sans | 17–18px | 400 | `line-height: 1.7` |
| Metadata / caption | Sans | 13–14px | 400–500 | `--ink-muted` |
| Label / kategori | Sans | 12px | 600 | uppercase, `letter-spacing: 0.08em` |

### 3.3 Aturan

* **Measure:** `65ch–75ch` untuk teks bacaan, tidak pernah lebih.
* **Ritme paragraf:** pilih **salah satu**:
  * Gaya web: jarak antar-paragraf `1.25em`, tanpa indentasi.
  * Gaya buku: indentasi `1.5em`, tanpa jarak antar-paragraf.
* **Rendering:**

```css
body {
  font-feature-settings: "liga", "kern";
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}
```

* Gunakan **tanda kutip tipografis** (“ ”), apostrof (’), dan tanda pisah yang benar (– untuk rentang, — untuk jeda).
* ❌ Dilarang teks rata kanan-kiri (*justify*) tanpa `hyphens: auto`.

---

## 4. Palet Warna

* **Kanvas:** `--bg-canvas` hangat. ❌ Dilarang putih murni `#fff` dan hitam murni `#000`.
* **Tinta:** utama `--ink-primary`, sekunder `--ink-secondary`, metadata `--ink-muted`.
* **Aksen tunggal** hanya untuk: tautan, tombol utama, tanda kutip, drop cap, dan penanda aktif.
* **Hierarki** dibangun lewat ukuran dan weight. Aksen tidak boleh dipakai untuk menghias heading.
* ❌ Dilarang gradien, pendaran neon, dan lebih dari satu warna aksen.

### Kontras (sudah diperiksa)

| Pasangan | Rasio | Status |
|---|---|---|
| `--ink-primary` di `--bg-canvas` | ≈ 16:1 | ✅ AAA |
| `--ink-secondary` di `--bg-canvas` | ≈ 7:1 | ✅ AAA |
| `--ink-muted` di `--bg-canvas` | ≈ 4.7:1 | ✅ AA |
| `--accent` di `--bg-canvas` | ≈ 5:1 | ✅ AA |

---

## 5. Geometri & Finishing

| Elemen | Spesifikasi |
|---|---|
| **Radius** | `2px–4px` untuk tombol, input, gambar. Kartu boleh benar-benar siku. ❌ Pill dan sudut bulat balon |
| **Border** | Hairline `1px solid var(--border)` |
| **Bayangan** | Hampir tidak dipakai. Bila perlu: `0 1px 2px rgba(28, 25, 23, 0.06)` |
| **Pemisah seksi** | `hr` 1px selebar kolom, atau ornamen tipografi (`* * *`, `❦`, `§`) di tengah, warna `--ink-muted` |
| **Gambar** | Bingkai tipis atau tanpa bingkai, radius `2px`, caption `13px` italic di bawah, rata kiri |

---

## 6. Tata Letak

| Konteks | Spesifikasi |
|---|---|
| Kolom artikel | maks `680px` (≈ 65–75ch), di-center |
| Gambar / figur lebar | boleh keluar kolom hingga `960px` |
| Gambar full-bleed | `100%` lebar viewport, dipakai hemat |
| Padding samping (mobile) | `20px–24px` |
| Header situs | tinggi `64px`, tidak sticky berat, boleh menyusut saat scroll |
| Jarak antar-section | `72px–96px` |

### 6.1 Header Artikel

Urutan: **label kategori → judul → subjudul → baris penulis**.

Baris penulis dalam satu baris: avatar `36px` bulat, nama, tanggal, waktu baca.

### 6.2 Beranda & Arsip

* Daftar vertikal satu kolom: judul serif, ringkasan 2 baris, metadata. Dipisah `hr` hairline.
* Grid kartu hanya untuk koleksi visual (contoh: buku), maksimal 3 kolom.

### 6.3 Footer

* Minimalis, tautan sekunder `14px`, dengan blok berlangganan bila relevan.

---

## 7. Komponen Editorial

### 7.1 Kutipan Blok (Blockquote)

* Border kiri `2px solid var(--accent)`, padding kiri `24px`.
* Font serif italic `22px`, warna `--ink-primary`.
* Atribusi di bawah: `14px`, sans, `--ink-muted`, diawali tanda pisah (—).

### 7.2 Pull Quote

* Boleh keluar kolom. Serif `28–32px`, border atas dan bawah hairline, rata tengah atau kiri.
* Maksimal **satu per 800 kata**.

### 7.3 Drop Cap

* Hanya pada paragraf pembuka artikel panjang.
* Serif, tinggi 3 baris, warna `--accent` atau `--ink-primary`.

```css
.article > p:first-of-type::first-letter {
  initial-letter: 3;
}
@supports not (initial-letter: 3) {
  .article > p:first-of-type::first-letter {
    float: left;
    font-size: 3.6em;
    line-height: 0.8;
    padding: 0.08em 0.1em 0 0;
  }
}
```

### 7.4 Catatan Kaki & Sidenote

* Angka superskrip warna `--accent`.
* Catatan di akhir artikel, atau sebagai sidenote di margin kanan (layar ≥ `1200px`), `14px`, `--ink-secondary`.

### 7.5 Kotak Catatan (Aside)

* Latar `--bg-panel`, border hairline, radius `4px`, padding `20px 24px`.
* Judul kecil uppercase `12px`.

### 7.6 Daftar

* Penanda bullet `--ink-muted`, jarak antar-item `0.5em`.
* Daftar bernomor memakai angka serif.

### 7.7 Kode & Tabel

* **Inline code:** latar `--bg-panel`, radius `3px`, padding `1px 5px`.
* **Tabel:** tanpa garis vertikal, hanya border-bottom hairline, header uppercase `12px`.

### 7.8 Tautan

* Pilih **satu gaya** dan konsisten:
  * `--ink-primary` dengan underline aksen, **atau**
  * `--accent` dengan underline tipis.
* Spesifikasi:

```css
a {
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
a:hover {
  text-decoration-thickness: 2px;
  color: var(--accent-hover);
}
```

### 7.9 Tombol

| Varian | Latar | Teks | Border |
|---|---|---|---|
| **Primary** | `--ink-primary` | `--bg-canvas` | tidak ada |
| **Secondary** | transparan | `--ink-primary` | `--border-strong` |

* Radius `3px`, tinggi `40px`, font sans weight 500.
* Hover hanya mengubah warna. Tanpa efek angkat atau bayangan.

### 7.10 Berlangganan / Newsletter

* Satu input dan satu tombol dalam satu baris, dengan teks pendukung singkat `14px`.
* ❌ Tidak ada pop-up yang menutup bacaan.

### 7.11 Progress Baca (Opsional)

* Garis `2px` di tepi atas, warna `--accent`.

---

## 8. Motion & Interaksi

* **Transisi:** `150ms–200ms ease` pada warna dan border saja.
* **Fokus keyboard:** `outline: 2px solid var(--accent); outline-offset: 3px`.
* ❌ Tanpa parallax, animasi masuk berlebihan, atau hover yang menggeser tata letak.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Hormati juga `prefers-color-scheme` bila pengguna belum memilih tema.

---

## 9. Responsif

| Breakpoint | Perilaku |
|---|---|
| ≥ 1200px | Sidenote tampil di margin, figur lebar aktif |
| 768–1199px | Satu kolom, sidenote menjadi catatan kaki |
| < 768px | Judul `32–36px`, body `17px`, padding `20px`, menu menjadi tombol sederhana |

* Jangan perkecil body di bawah `16px`.
* Gambar selalu `max-width: 100%; height: auto`.

---

## 10. Aksesibilitas

* Kontras teks minimal WCAG AA (`4.5:1`). Pasangan token di bagian 4 sudah diperiksa, tetapi periksa ulang bila mengganti aksen.
* Heading berurutan. Judul artikel adalah **satu-satunya** `h1`.
* Tautan dapat dikenali tanpa warna (garis bawah wajib).
* Gambar informatif wajib punya `alt`. Gambar dekoratif memakai `alt=""`.
* Dukung zoom teks hingga **200%** tanpa kehilangan tata letak.
* Sediakan tautan "Lewati ke konten" bila header memuat banyak tautan.

---

## 11. Aturan untuk Agen AI

1. **Gunakan token**, bukan nilai hardcode.
2. **Tulisan dulu.** Tentukan hierarki tipografi sebelum menambah komponen apa pun.
3. **Satu aksen saja**, dan hanya untuk elemen yang tercantum di bagian 4.
4. **Jangan menambah dekorasi** yang tidak diminta: ikon, ilustrasi, gradien, kartu berbayang.
5. **Bila ragu,** pilih opsi yang lebih lapang, lebih polos, dan lebih mirip buku cetak.
6. **Terapkan tipografi benar:** kutip tipografis, tanda pisah, hyphenation.
7. **Bangun light dan dark** sekaligus, dengan gelap tetap hangat (bukan abu dingin).
8. **Verifikasi** dengan checklist bagian 12.

---

## 12. Checklist Cepat

### ✅ Lakukan
- [ ] Kanvas krem hangat `#fcfbf9`
- [ ] Heading serif, body sans (atau serif untuk esai)
- [ ] Measure `65–75ch`
- [ ] Satu aksen tinta
- [ ] Hairline `1px`
- [ ] Tanda kutip tipografis
- [ ] Ruang kosong lapang, jarak section `72–96px`
- [ ] Mode gelap hangat `#1a1816`

### ❌ Hindari
- [ ] Putih / hitam murni
- [ ] Gradien
- [ ] Pill dan sudut bulat balon
- [ ] Bayangan tebal
- [ ] Pop-up yang menutup bacaan
- [ ] Warna aksen ganda
- [ ] Teks justify tanpa hyphenation
- [ ] Animasi dekoratif

---

*Preset: Editorial & Content · Versi 1.1*