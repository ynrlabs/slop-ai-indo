# DESIGN.md - Developer Tool & Dark Craft (ala Raycast)

> **Referensi gaya:** Raycast · Linear Dark · Developer Productivity Showcase
> **Satu kalimat:** Kanvas obsidian gelap pekat, kartu bento dengan border hairline dan kilau tepi atas 1px, tipografi putih tajam, aksen merah crimson tunggal, serta preview command palette yang terasa presisi.

Dokumen ini memandu agen AI dan developer membangun **antarmuka developer tool, produktivitas tim, dan product showcase bertema gelap** yang terasa *craft-oriented* dan buatan manusia, tanpa gradien ungu-biru generik AI maupun pendaran neon berlebihan.

---

## Daftar Isi

1. [Prinsip Inti](#1-prinsip-inti)
2. [Design Tokens](#2-design-tokens)
3. [Geometri & Pencahayaan Permukaan](#3-geometri--pencahayaan-permukaan)
4. [Palet Warna & Aksen Crimson](#4-palet-warna--aksen-crimson)
5. [Tipografi & Hierarki Gelap](#5-tipografi--hierarki-gelap)
6. [Pola Tata Letak & Seksi](#6-pola-tata-letak--seksi)
7. [Komponen Khas: Command Palette & Bento Card](#7-komponen-khas-command-palette--bento-card)
8. [Aturan Anti-Slop untuk Agen AI](#8-aturan-anti-slop-untuk-agen-ai)

---

## 1. Prinsip Inti

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Obsidian Tenang, Bukan Hitam Mati** | Gunakan gradasi halus antara kanvas `#070709` dan permukaan kartu `#111114` agar kedalaman tetap terbaca tanpa warna mencolok. |
| 2 | **Hairline & Top-Edge Highlight** | Pisahkan kartu dengan border `1px solid rgba(255,255,255,0.08)` dan kilau garis atas `inset 0 1px 0 rgba(255,255,255,0.06)`. |
| 3 | **Tombol Utama Putih Kontras Tinggi** | CTA primer memakai latar putih `#ffffff` dengan teks gelap `#09090b`, bukan tombol gradien warna-warni. |
| 4 | **Interaksi Berbasis Keyboard & Command** | Jadikan Command Palette (`Cmd+K`) dan pintasan keyboard sebagai elemen visual utama yang autentik. |

---

## 2. Design Tokens

```css
:root {
  color-scheme: dark;

  /* Surface */
  --bg-canvas:       #070709;  /* kanvas utama obsidian */
  --bg-surface:      #111114;  /* kartu bento, panel fitur, footer banner */
  --bg-elevated:     #18181c;  /* command palette, popover, dropdown */
  --bg-subtle:       #141418;  /* input latar gelap, tombol sekunder */
  --bg-hover:        #1f1f24;  /* hover item daftar / command */

  /* Border & Highlight */
  --border:          rgba(255, 255, 255, 0.08);
  --border-strong:   rgba(255, 255, 255, 0.16);
  --highlight-top:   inset 0 1px 0 rgba(255, 255, 255, 0.06);

  /* Teks */
  --text-primary:    #f4f4f5;  /* judul utama, label aktif */
  --text-secondary:  #a1a1aa;  /* subjudul, isi daftar kartu */
  --text-muted:      #71717a;  /* metadata, pintasan kbd, link footer */

  /* CTA Primer (Monokrom Tajam) */
  --cta-bg:          #ffffff;
  --cta-bg-hover:    #e4e4e7;
  --cta-text:        #09090b;

  /* Aksen Merek Tunggal (Crimson) */
  --brand:           #ff6363;  /* ikon merek, aksen garis/cahaya halus */
  --brand-deep:      #e11d48;
  --brand-soft:      rgba(255, 99, 99, 0.12);

  /* Semantik */
  --success:         #34d399;
  --warning:         #fbbf24;
  --danger:          #f87171;

  /* Radius */
  --radius-sm:       4px;      /* badge kbd, tag kecil */
  --radius-md:       6px;      /* tombol aksi, input email */
  --radius-lg:       10px;     /* kartu bento, command palette, banner CTA */

  /* Bayangan */
  --shadow-palette:  0 20px 50px rgba(0, 0, 0, 0.65);
  --shadow-card:     0 1px 2px rgba(0, 0, 0, 0.4);

  /* Layout & Motion */
  --container-max:   1080px;
  --header-h:        60px;
  --duration:        140ms;
  --ease:            ease-out;
}
```

---

## 3. Geometri & Pencahayaan Permukaan

- **Tombol & Input:** Gunakan radius tegas `6px` (`--radius-md`). Tombol primer berwarna putih solid (`#ffffff`) dengan teks gelap (`#09090b`); tombol sekunder memakai latar `--bg-subtle` dan border `1px solid var(--border)`.
- **Kartu Bento & Panel:** Gunakan `10px` (`--radius-lg`) dengan kombinasi `border: 1px solid var(--border)` dan `box-shadow: var(--highlight-top)`.
- **Pencahayaan Halus, Bukan Neon:** Hindari `box-shadow` menyala lebar di luar kartu. Jika butuh aksen atmosferik (misal di belakang hero atau di atas footer), gunakan sapuan cahaya merah/putih yang sangat redup dan terarah.

---

## 4. Palet Warna & Aksen Crimson

1. **Monokrom Dominan:** 90% antarmuka memakai skala abu-abu gelap netral (`#070709` sampai `#f4f4f5`).
2. **Aksen Crimson Terkendali:** Warna `--brand` (`#ff6363`) hanya dipakai pada logo merek, indikator status kritis, atau aksen grafis geometris minimal, tidak untuk latar tombol CTA massal.
3. **Keterbacaan di Mode Gelap:** Pastikan teks isi kartu memakai minimal `--text-secondary` (`#a1a1aa`) di atas `#111114` agar tetap memenuhi rasio kontras WCAG AA.

---

## 5. Tipografi & Hierarki Gelap

- **Font:** Sans-serif bersih (`Inter` atau `Geist`) untuk antarmuka dan `JetBrains Mono` untuk shortcut keyboard (`Cmd + K`) serta cuplikan teknis.
- **Judul Seksi:** Terpusat, ukuran ringkas dan padat (`32px - 44px`), *letter-spacing* rapat (`-0.02em`), dipasangkan dengan subjudul 1 baris berwarna `--text-secondary`.
- **Judul Kartu Bento:** Padat, kontras tinggi (`#f4f4f5`), diawali ikon monokrom ukuran `16px - 18px`.

---

## 6. Pola Tata Letak & Seksi

1. **Navbar Gelap Minimalis:** Logo merah-putih di kiri, 6-8 tautan teks ringkas di tengah, `Log in` + tombol putih `Download` di kanan.
2. **Hero Berbasis Produk:** Judul utama dipasangkan langsung dengan mockup **Command Palette** interaktif di tengah, diikuti subjudul pendek dan dua tombol aksi (`Download` putih + `Watch the film` gelap).
3. **Grid Fitur Bento 3x2:** Kartu berukuran seragam dalam grid 3 kolom (`gap: 16px`), masing-masing berisi ikon, judul singkat, dan 3-5 poin fitur ringkas.
4. **Blok Keamanan & Kepatuhan:** 2 kartu highlight horizontal di atas grid 3x2 item keamanan.
5. **Customer Stories (3 Kolom):** Kartu gelap dengan logo monokrom mitra di kiri atas, ringkasan 2 baris, dan tautan `Read story ->`.
6. **Banner CTA & Footer Multi-Kolom:** Kotak banner 2 kolom (judul + CTA di kiri, checklist di kanan), diikuti aksen grafis halus di atas direktori footer 5-6 kolom dan form langganan newsletter.

---

## 7. Komponen Khas: Command Palette & Bento Card

### Command Palette (`Cmd + K`)
- Lebar maksimal `640px`, latar `--bg-elevated` (`#18181c`), border `1px solid var(--border-strong)`, dan `--shadow-palette`.
- Bar pencarian di atas dengan pemisah `1px solid var(--border)`, daftar hasil dengan state aktif `--bg-hover`, serta label pintasan `<kbd>` (`4px` radius, border tipis) di sisi kanan.

### Bento Feature Card
- Padding `24px`, latar `--bg-surface` (`#111114`), border `1px solid var(--border)`, dan `--highlight-top`.
- Daftar item di dalam kartu memakai ikon centang/dot monokrom kecil (`--text-muted`), bukan emoji.

---

## 8. Aturan Anti-Slop untuk Agen AI

1. **DILARANG gradien ungu-biru-cyan neon** (`#6366f1 -> #a855f7 -> #06b6d4`) yang menjadi ciri khas template AI gelap.
2. **DILARANG efek glassmorphism berat** (`backdrop-filter: blur(24px)`) yang menumpuk dan mengurangi keterbacaan teks.
3. **DILARANG tombol kapsul (`rounded-full`)** pada tombol aksi utama atau kartu fitur.
4. **DILARANG emoji prefix** pada judul kartu, item daftar, atau tombol CTA; gunakan ikon SVG stroke tipis (`1.5px`) atau monokrom.
5. **DILARANG animasi dekoratif berlebihan:** Gunakan transisi CSS ringkas (`140ms ease-out`) hanya pada hover border atau item command palette.
