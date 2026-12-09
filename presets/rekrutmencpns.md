# DESIGN.md - EdTech & Platform Tryout (ala rekrutmencpns.id)

> **Referensi gaya:** rekrutmencpns.id · Portal EdTech Sipil Modern
> **Satu kalimat:** Kanvas terang biru-putih yang bersih, aksen biru sipil tunggal, kartu fitur pastel lembut dengan border tipis, dan tata letak terstruktur untuk platform bimbel, tryout CAT, serta dashboard ujian.

Dokumen ini memandu agen AI dan developer membangun **antarmuka platform edukasi, tryout, simulasi CAT, dan SaaS informasi publik** yang terasa modern, kredibel, dan buatan manusia (*human-crafted*) tanpa pola slop AI (tanpa gradien ungu-biru, tanpa pendaran neon, tanpa kartu kaca menumpuk).

---

## Daftar Isi

1. [Prinsip Inti](#1-prinsip-inti)
2. [Design Tokens](#2-design-tokens)
3. [Geometri & Elevasi](#3-geometri--elevasi)
4. [Palet Warna & Kartu Pastel](#4-palet-warna--kartu-pastel)
5. [Tipografi & Penekanan Judul](#5-tipografi--penekanan-judul)
6. [Pola Tata Letak & Seksi](#6-pola-tata-letak--seksi)
7. [Komponen Khas Platform Tryout / CAT](#7-komponen-khas-platform-tryout--cat)
8. [Aturan Anti-Slop untuk Agen AI](#8-aturan-anti-slop-untuk-agen-ai)

---

## 1. Prinsip Inti

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Terang, Bersih, Kredibel** | Dominasi putih `#ffffff` dan kanvas biru sangat muda `#f6f9fe` memberi kesan resmi, tenang, dan mudah dibaca lama. |
| 2 | **Biru Sipil sebagai Jangkar** | Gunakan satu warna utama biru (`#0284c7` / `#0077d4`) untuk CTA utama, angka penting, stepper, dan kartu paket unggulan. |
| 3 | **Pastel Lembut untuk Diferensiasi** | Gunakan tint biru, kuning hangat, dan hijau mint yang sangat tipis hanya untuk membedakan kartu fitur atau status soal. |
| 4 | **Preview Produk Nyata** | Tampilkan simulasi UI nyata (seperti kisi soal CAT, timer, dan tabel ambang batas) alih-alih ilustrasi abstrak AI generik. |

---

## 2. Design Tokens

```css
:root {
  color-scheme: light;

  /* Surface */
  --bg-canvas:       #f6f9fe;  /* kanvas utama biru-putih lembut */
  --bg-surface:      #ffffff;  /* kartu, navbar, tabel, modal */
  --bg-subtle:       #f1f5f9;  /* baris hover, latar input sekunder */
  --bg-tint-blue:    #eff6ff;  /* kartu fitur info / banner CTA */
  --bg-tint-amber:   #fffbeb;  /* kartu fitur highlight / soal ragu */
  --bg-tint-mint:    #ecfdf5;  /* kartu fitur sukses / passing grade */

  /* Border */
  --border:          #e2e8f0;  /* hairline kartu, tabel, accordion */
  --border-strong:   #cbd5e1;  /* hover kartu, input fokus */
  --border-blue:     #bfdbfe;  /* border kartu tint biru */

  /* Teks */
  --text-primary:    #0f172a;  /* judul utama, angka statistik */
  --text-secondary:  #475569;  /* deskripsi, subjudul, label fitur */
  --text-muted:      #64748b;  /* caption, metadata tanggal */

  /* Aksen Utama (Biru Sipil) */
  --brand:           #0284c7;  /* tombol utama, penekanan frasa judul */
  --brand-hover:     #0369a1;
  --brand-solid:     #0077d4;  /* kartu paket unggulan */
  --brand-soft:      rgba(2, 132, 199, 0.08);

  /* Semantik */
  --success:         #059669;  /* centang fitur, lulus ambang batas */
  --warning:         #d97706;  /* badge "Baru", penanda ragu-ragu CAT */
  --danger:          #dc2626;  /* waktu kritis, error validasi */

  /* Radius */
  --radius-sm:       4px;      /* badge, nomor grid soal CAT */
  --radius-md:       6px;      /* tombol aksi, input, baris FAQ */
  --radius-lg:       10px;     /* kartu fitur, tabel, mockup CAT, pricing */

  /* Bayangan */
  --shadow-card:     0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02);
  --shadow-float:    0 8px 24px rgba(15, 23, 42, 0.06);

  /* Layout & Motion */
  --container-max:   1120px;
  --header-h:        64px;
  --duration:        150ms;
  --ease:            ease-out;
}
```

---

## 3. Geometri & Elevasi

- **Tombol & Input:** Wajib menggunakan radius tegas `6px` (`--radius-md`). Dilarang menggunakan tombol kapsul penuh (`rounded-full`) untuk CTA utama.
- **Kartu & Panel:** Gunakan `10px` (`--radius-lg`) dengan border `1px solid var(--border)`.
- **Badge & Grid Soal CAT:** Gunakan `4px` (`--radius-sm`) agar kotak nomor soal `1..110` rapi dan padat.
- **Bayangan Minimalis:** Andalkan border hairline untuk pemisahan elemen. Bayangan lembut (`--shadow-float`) hanya untuk kartu statistik hero, mockup preview CAT, dan kartu pricing utama.

---

## 4. Palet Warna & Kartu Pastel

1. **Kanvas Terang dengan Sapuan Biru Halus:** Latar halaman memakai `#f6f9fe` dengan radial gradient biru sangat tipis (`rgba(2, 132, 199, 0.06)`) di sudut atas, bukan warna solid gelap atau gradien ungu.
2. **Kartu Fitur 2x2:** Gunakan latar pastel lembut (`--bg-tint-blue`, `--bg-tint-amber`, `--bg-tint-mint`, `#ffffff`) dengan ikon kecil di dalam kotak `32px x 32px` ber-radius `6px`.
3. **Kartu Paket Unggulan:** Kontras tinggi dengan latar solid `--brand-solid` (`#0077d4`), teks putih murni `#ffffff`, ikon centang biru muda, dan tombol CTA putih dengan teks biru gelap.

---

## 5. Tipografi & Penekanan Judul

- **Font:** Sans-serif geometris/humanis bersih (`Plus Jakarta Sans` atau `Inter`) untuk seluruh antarmuka.
- **Angka Statistik & Timer:** Wajib `font-variant-numeric: tabular-nums` agar angka timer ujian, jumlah soal, dan skor tidak bergeser saat berubah.
- **Pola Penekanan Judul:** Gunakan teks gelap `#0f172a` dan sorot **hanya kata kunci terakhir/inti** dengan warna `--brand` (`#0284c7`), misalnya:
  - `Wujudkan Mimpi Jadi` **`ASN 2026`**
  - `Tiga subtes,` **`tiga ambang batas`**
  - `Investasi untuk` **`masa depanmu`**

---

## 6. Pola Tata Letak & Seksi

1. **Navbar Sticky:** Logo kiri, tautan navigasi tengah (maksimal 5-6 item, satu badge `Baru` warna amber bila perlu), tombol `Masuk` (outline) dan `Daftar Gratis` (solid biru) di kanan.
2. **Hero Split (2 Kolom):** Kiri berisi badge konteks kecil, judul H1 2 baris, subjudul singkat 2 baris, dan 2 tombol aksi; kanan berisi foto manusia asli atau visual produk berbingkai rapi.
3. **Stats Strip (4 Kolom):** Satu kartu putih horizontal di bawah hero dengan pemisah garis vertikal `1px solid var(--border)`.
4. **Feature Split & Mockup CAT:** Penjelasan singkat 3 poin di kiri, disandingkan dengan preview antarmuka ujian CAT interaktif di kanan.
5. **Tabel Ambang Batas & Timeline Jadwal:** Kartu putih bersih dengan baris terstruktur, kolom angka rata kanan/tengah, dan status badge ringkas.
6. **Stepper Horizontal 4 Langkah:** Ikon lingkaran biru berukuran konsisten (`40px`) yang dihubungkan garis putus-putus horizontal tipis (`1px dashed var(--border-strong)`).
7. **Pricing 2 Kolom & FAQ 2 Kolom:** Paket Gratis vs Paket Premium sejajar, diikuti daftar pertanyaan 2 kolom dengan ikon `+` di kanan.

---

## 7. Komponen Khas Platform Tryout / CAT

### Grid Nomor Soal CAT
- Kotak ukuran `32px x 32px` dengan `border-radius: 4px` dan angka `tabular-nums`:
  - **Sudah dijawab:** Latar `--brand`, teks `#ffffff`.
  - **Sedang aktif / Ragu-ragu:** Latar `--warning` (`#f59e0b`) atau border fokus `2px solid --brand`.
  - **Belum dijawab:** Latar `#ffffff`, border `1px solid var(--border)`, teks `--text-secondary`.

### Tabel Passing Grade / Skor
- Header tabel latar `#f8fafc` dengan teks uppercase kecil (`12px`, `letter-spacing: 0.04em`, `--text-muted`).
- Nilai ambang batas memakai warna `--brand` atau `--success` dengan bobot `600`.

---

## 8. Aturan Anti-Slop untuk Agen AI

1. **DILARANG gradien ungu-biru generik AI** (`indigo -> purple -> pink`) atau efek glow neon.
2. **DILARANG tombol kapsul (`rounded-full`)** pada tombol CTA, kartu, maupun baris FAQ.
3. **DILARANG emoji prefix** pada judul seksi, label fitur, tombol CTA, atau item FAQ; gunakan ikon SVG stroke tipis (`1.5px - 1.75px`).
4. **DILARANG metrik palsu tanpa konteks:** Jika membangun halaman baru dari preset ini, ganti angka statistik placeholder dengan data asli dari database atau konfigurasi proyek.
5. **Wajib kontras WCAG AA:** Pastikan teks di atas latar pastel (`--bg-tint-*`) tetap memakai `--text-primary` (`#0f172a`) atau `--text-secondary` (`#475569`).
