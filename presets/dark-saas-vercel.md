# DESIGN.md — Dark Modern

> **Referensi gaya:** Vercel · Supabase · Raycast · Linear
> **Satu kalimat:** Kanvas gelap matte, struktur dari border hairline, monokrom bersih, dan satu aksen tajam.

Dokumen ini adalah **sumber kebenaran visual** untuk agen AI dan developer. Jika ada keputusan desain yang belum diatur di sini, pilih opsi yang **paling tenang, paling datar, dan paling monokrom**.

---

## Daftar Isi

1. [Prinsip Inti](#1-prinsip-inti)
2. [Design Tokens](#2-design-tokens)
3. [Geometri & Batas](#3-geometri--batas)
4. [Tipografi](#4-tipografi)
5. [Spacing & Layout](#5-spacing--layout)
6. [Komponen](#6-komponen)
7. [Interaksi & Motion](#7-interaksi--motion)
8. [Aksesibilitas](#8-aksesibilitas)
9. [Contoh Implementasi](#9-contoh-implementasi)
10. [Aturan untuk Agen AI](#10-aturan-untuk-agen-ai)
11. [Checklist Cepat](#11-checklist-cepat)

---

## 1. Prinsip Inti

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Struktur dari garis, bukan bayangan** | Border `1px` menentukan hierarki. Bayangan hanya untuk elemen melayang. |
| 2 | **Monokrom dulu, aksen belakangan** | UI harus tetap terbaca dan terstruktur jika warna aksen dihapus total. |
| 3 | **Kontras lewat tingkat keabuan** | Bedakan lapisan dengan zinc berbeda, bukan dengan warna baru. |
| 4 | **Padat tapi lega** | Informasi rapat di dalam grup, jarak antar-grup tegas. |
| 5 | **Tenang** | Tidak ada elemen yang berteriak. Perhatian diarahkan oleh kontras, bukan efek. |

---

## 2. Design Tokens

### 2.1 Token CSS

```css
:root {
  color-scheme: dark;

  /* Surface (makin tinggi = makin terang) */
  --bg-canvas:   #09090b; /* zinc-950 · latar halaman, BUKAN #000 */
  --bg-surface:  #121215; /* kartu, panel */
  --bg-elevated: #18181b; /* zinc-900 · dropdown, modal, hover baris */

  /* Border */
  --border:        #27272a; /* zinc-800 · default */
  --border-strong: #3f3f46; /* zinc-700 · hover & fokus */

  /* Teks */
  --text-primary:   #f4f4f5; /* zinc-100 · judul, nilai penting */
  --text-secondary: #a1a1aa; /* zinc-400 · deskripsi, label */
  --text-muted:     #71717a; /* zinc-500 · placeholder, caption non-kritis */

  /* Aksen (pilih SATU) */
  --accent:        #3b82f6;   /* alternatif: #10b981 */
  --accent-subtle: rgba(59, 130, 246, 0.12); /* latar badge/info */

  /* Status */
  --success: #22c55e;
  --warning: #eab308;
  --danger:  #ef4444;

  /* Elevasi (hanya elemen melayang) */
  --shadow-float: 0 8px 24px rgba(0, 0, 0, 0.4);

  /* Radius */
  --radius-card:   8px;
  --radius-modal:  12px;
  --radius-control: 6px;
  --radius-badge:  4px;

  /* Motion */
  --ease: ease-out;
  --duration: 150ms;
}
```

### 2.2 Pemetaan Tailwind

| Token | Tailwind |
|---|---|
| `--bg-canvas` | `zinc-950` |
| `--bg-elevated` | `zinc-900` |
| `--border` | `zinc-800` |
| `--border-strong` | `zinc-700` |
| `--text-primary` | `zinc-100` |
| `--text-secondary` | `zinc-400` |
| `--text-muted` | `zinc-500` |

### 2.3 Aturan Warna

* **Satu aksen per layar.** Jangan campur biru dan hijau sebagai aksen setara.
* **Tombol utama:** latar `#fafafa`, teks `#09090b`. Gunakan `--accent` hanya bila perlu penekanan fungsional (misalnya link, fokus aktif, progress).
* **Dilarang gradien** (ungu-cyan maupun dekoratif) di latar, tombol, atau teks.
* **Dilarang hitam murni `#000`.** Kanvas selalu `#09090b`.
* **Warna status** hanya untuk status. Jangan dipakai sebagai dekorasi.

---

## 3. Geometri & Batas

| Elemen | Radius | Catatan |
|---|---|---|
| Kartu, panel | `8px` | |
| Modal | `12px` | Satu-satunya yang boleh lebih besar |
| Tombol, input, dropdown | `6px` | **Dilarang** kapsul / pill |
| Badge, tag | `4px` | Kecil dan tegas |
| Avatar | `50%` | Satu-satunya bentuk bulat penuh |

**Border**
* Wajib `1px solid`.
* Default `#27272a`, hover/fokus `#3f3f46`.

**Bayangan**
* ❌ Dilarang glow neon, contoh: `0 0 15px #06b6d4`.
* ✅ Hanya untuk elemen melayang (dropdown, modal, popover, toast): `0 8px 24px rgba(0,0,0,0.4)`.
* Kartu dan tombol **tidak** memakai bayangan pada kondisi apa pun.

---

## 4. Tipografi

### 4.1 Font

| Peran | Stack |
|---|---|
| Sans | `"Geist Sans", "Inter", system-ui, sans-serif` |
| Mono | `"Geist Mono", "JetBrains Mono", ui-monospace, monospace` |

Gunakan **mono** untuk: path, hash, API key, ID, metrik, angka tabel, dan data key-value.

### 4.2 Skala

| Peran | Ukuran | Weight | Letter-spacing | Warna |
|---|---|---|---|---|
| Display / H1 | 32–40px | 600 | `-0.02em` | `--text-primary` |
| H2 | 24px | 600 | `-0.01em` | `--text-primary` |
| H3 | 18px | 500 | `0` | `--text-primary` |
| Body | 14–15px | 400 | `0` | `--text-secondary` |
| Caption / label | 12–13px | 500 | `0` | `--text-secondary` |

### 4.3 Aturan

* `line-height: 1.6` untuk body, `1.2–1.3` untuk judul.
* **Hindari weight 700+.** Di latar gelap teks tebal terlihat berat dan seolah berpendar.
* Judul → `--text-primary`. Deskripsi → `--text-secondary`.
* Aktifkan `font-variant-numeric: tabular-nums` untuk kolom angka.
* Lebar baris bacaan maksimum `65ch`.

---

## 5. Spacing & Layout

* **Basis grid 4px.** Gunakan hanya: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`.
* **Padding kartu:** `16px` (padat) atau `24px` (standar).
* **Jarak antar-section:** minimal `48px`.
* **Jarak antar-elemen dalam grup:** `8–16px`.
* **Lebar konten maksimum:** `1200px`, rata tengah.
* **Breakpoint:** `640 · 768 · 1024 · 1280`.

Prinsip ritme: **rapat di dalam grup, lega di antar-grup.** Jika dua elemen berhubungan, jaraknya harus lebih kecil daripada jarak ke elemen lain.

---

## 6. Komponen

### 6.1 Tombol

| Varian | Latar | Teks | Border | Hover |
|---|---|---|---|---|
| **Primary** | `#fafafa` | `#09090b` | tidak ada | latar `#e4e4e7` |
| **Secondary** | transparan | `--text-primary` | `--border-strong` | latar `--bg-elevated` |
| **Ghost** | transparan | `--text-secondary` | tidak ada | teks `--text-primary` |
| **Danger** | transparan | `--danger` | `--danger` @ 40% | latar `--danger` @ 10% |

* Tinggi `36px`, padding horizontal `14px`, radius `6px`, font 14px weight 500.
* State **disabled:** opacity `0.5`, `cursor: not-allowed`, tanpa hover.
* State **loading:** spinner 14px menggantikan ikon, lebar tombol tidak berubah.

### 6.2 Kartu

* Latar `--bg-surface`, border `--border`, radius `8px`.
* Hover (jika interaktif): border naik ke `--border-strong`.
* Tanpa bayangan pada semua kondisi.
* Susunan isi: judul (H3) → deskripsi (secondary) → aksi.

### 6.3 Input

* Latar `--bg-canvas`, border `--border`, tinggi `36px`, radius `6px`.
* Placeholder `--text-muted`.
* **Fokus:** border `--text-secondary` + ring `0 0 0 3px rgba(161,161,170,0.15)`. Bukan ring neon.
* **Error:** border `--danger`, pesan error di bawah input (12px, `--danger`) disertai ikon, tidak hanya warna.
* Label selalu terlihat di atas input, jangan hanya placeholder.

### 6.4 Tabel

* Header 12px, uppercase opsional, `--text-secondary`.
* Pemisah baris hanya `border-bottom: 1px solid var(--border)`. Tanpa zebra stripe.
* Hover baris: latar `--bg-elevated`.
* Angka rata kanan dan memakai font mono.

### 6.5 Badge & Tag

* Radius `4px`, tinggi `20–22px`, font 12px weight 500.
* Netral: latar `--bg-elevated`, border `--border`, teks `--text-secondary`.
* Status: latar warna status @ 12%, teks warna status, border warna status @ 30%.

### 6.6 Status Indicator

* Dot solid `6px` + teks di sampingnya.
* `#22c55e` live · `#eab308` pending · `#ef4444` error.
* Warna **tidak boleh** menjadi satu-satunya penanda. Selalu sertakan teks atau ikon.

### 6.7 Modal, Dropdown, Toast

* Latar `--bg-elevated`, border `--border-strong`, `--shadow-float`.
* Modal radius `12px`, overlay `rgba(0,0,0,0.6)` tanpa blur berlebihan.
* Dropdown item tinggi `32px`, hover latar `--bg-surface`.

---

## 7. Interaksi & Motion

* **Transisi:** `150ms ease-out`, hanya pada `color`, `border-color`, `background-color`.
* **Fokus keyboard:** `outline: 2px solid var(--text-secondary); outline-offset: 2px`. **Jangan dihapus.**
* **Animasi:** minimal. Tidak ada bounce, glow berdenyut, atau parallax.
* Hormati preferensi gerak:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 8. Aksesibilitas

* Kontras teks normal minimal **4.5:1**, teks besar minimal **3:1**.
* `--text-primary` dan `--text-secondary` aman untuk semua teks.
* `--text-muted` **hanya** untuk placeholder dan caption non-kritis. Jangan dipakai untuk informasi penting.
* Target sentuh minimal `36px` (ideal `44px` di mobile).
* Semua elemen interaktif bisa dijangkau keyboard dan punya fokus yang terlihat.
* Status tidak hanya dibedakan lewat warna.

---

## 9. Contoh Implementasi

### Kartu + tombol

```html
<article class="card">
  <h3>Deployment</h3>
  <p>Build terakhir selesai 2 menit lalu.</p>
  <span class="status"><i class="dot dot--live"></i> Live</span>
  <button class="btn btn--primary">Lihat detail</button>
</article>
```

```css
.card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
  padding: 24px;
  transition: border-color var(--duration) var(--ease);
}
.card:hover { border-color: var(--border-strong); }

.btn {
  height: 36px;
  padding: 0 14px;
  border-radius: var(--radius-control);
  font: 500 14px/1 var(--font-sans, system-ui);
  transition: background-color var(--duration) var(--ease);
}
.btn--primary { background: #fafafa; color: #09090b; border: 0; }
.btn--primary:hover { background: #e4e4e7; }

.dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; }
.dot--live { background: var(--success); }
```

---

## 10. Aturan untuk Agen AI

Saat membangun UI dari dokumen ini:

1. **Gunakan token, jangan hardcode.** Semua warna, radius, dan spacing berasal dari bagian 2 dan 5.
2. **Mulai tanpa aksen.** Bangun seluruh layar monokrom, lalu tambahkan aksen hanya pada 1–2 elemen kunci.
3. **Jangan menambah dekorasi** yang tidak diminta: ikon berlebihan, emoji di UI, ilustrasi, partikel, atau pola latar.
4. **Bila ragu antara dua opsi,** pilih yang lebih datar, lebih kecil, dan lebih monokrom.
5. **Semua state wajib ada:** default, hover, fokus, disabled, loading, error, kosong.
6. **Tulis teks UI singkat dan lugas.** Tanpa tanda seru, tanpa jargon pemasaran.
7. **Verifikasi sebelum selesai** dengan checklist di bagian 11.

---

## 11. Checklist Cepat

### ✅ Lakukan
- [ ] Kanvas `#09090b`, kartu `#121215`
- [ ] Border hairline `1px` di semua kontainer
- [ ] Teks `zinc-100` untuk judul, `zinc-400` untuk deskripsi
- [ ] Satu aksen saja per layar
- [ ] Font mono untuk data teknis
- [ ] Fokus keyboard terlihat
- [ ] Grid 4px dan jarak antar-section ≥ 48px

### ❌ Hindari
- [ ] Neon glow dan `box-shadow` berwarna
- [ ] Gradien ungu-cyan atau gradien dekoratif
- [ ] Tombol pill / kapsul
- [ ] Hitam murni `#000`
- [ ] Bayangan tebal pada kartu
- [ ] Lebih dari satu warna aksen
- [ ] Font weight 700+ pada latar gelap
- [ ] Status yang hanya dibedakan lewat warna

---

*Preset: Dark Modern · Versi 1.1*