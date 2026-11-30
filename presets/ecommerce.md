# DESIGN.md — E-Commerce & Storefront

> **Referensi gaya:** Shopify (tema Dawn) · Everlane · Uniqlo · Muji · Stripe Checkout
> **Satu kalimat:** Foto produk sebagai bintang, kanvas bersih, harga yang jelas, dan jalur menuju checkout yang pendek.

Dokumen ini memandu agen AI dan developer membangun **toko online**: katalog, halaman produk, keranjang, dan checkout. Pasangan dari [`DESIGN-fintech.md`](./DESIGN-fintech.md) untuk aturan angka dan alur pembayaran.

---

## Daftar Isi

1. [Prinsip Inti](#1-prinsip-inti)
2. [Design Tokens](#2-design-tokens)
3. [Geometri & Batas](#3-geometri--batas)
4. [Tipografi & Harga](#4-tipografi--harga)
5. [Tata Letak](#5-tata-letak)
6. [Komponen Katalog](#6-komponen-katalog)
7. [Halaman Produk (PDP)](#7-halaman-produk-pdp)
8. [Keranjang & Checkout](#8-keranjang--checkout)
9. [State & Interaksi](#9-state--interaksi)
10. [Responsif](#10-responsif)
11. [Aksesibilitas & Performa](#11-aksesibilitas--performa)
12. [Aturan untuk Agen AI](#12-aturan-untuk-agen-ai)
13. [Checklist Cepat](#13-checklist-cepat)

---

## 1. Prinsip Inti

| # | Prinsip | Artinya dalam praktik |
|---|---|---|
| 1 | **Produk adalah bintang** | UI netral dan mundur, supaya foto produk yang berbicara. |
| 2 | **Harga tidak boleh ambigu** | Harga, diskon, ongkir, dan total terlihat jelas sebelum pembeli bertanya. |
| 3 | **Jalur pendek ke checkout** | Setiap langkah tambahan harus punya alasan. |
| 4 | **Kepercayaan lewat kejelasan** | Stok, pengiriman, retur, dan keamanan dinyatakan terang, bukan lewat banner ramai. |
| 5 | **Tenang, bukan berisik** | Promosi tanpa warna menyala, hitung mundur palsu, atau urgensi buatan. |

---

## 2. Design Tokens

```css
:root {
  color-scheme: light;

  /* Surface */
  --bg-canvas:  #ffffff;
  --bg-subtle:  #f8fafc;  /* section selang-seling, placeholder gambar */
  --bg-media:   #f1f5f9;  /* latar foto produk */

  /* Border */
  --border:        #e2e8f0;
  --border-strong: #cbd5e1;

  /* Teks */
  --text-primary:   #0f172a;
  --text-secondary: #475569;
  --text-muted:     #64748b;

  /* Aksen tunggal (pilih SATU) */
  --accent:       #0f172a;  /* tombol utama monokrom, gaya katalog */
  --accent-hover: #1e293b;
  --link:         #1d4ed8;  /* alternatif: pakai --accent bergaris bawah */

  /* Fungsional */
  --sale:    #b91c1c;  /* harga diskon, teks */
  --sale-bg: #fef2f2;
  --success: #047857;  --success-bg: #ecfdf5;
  --warning: #b45309;  --warning-bg: #fffbeb;
  --danger:  #b91c1c;  --danger-bg:  #fef2f2;
  --rating:  #b45309;  /* bintang ulasan */

  /* Radius */
  --radius-sm: 3px;  /* badge */
  --radius:    4px;  /* tombol, input, gambar produk */
  --radius-lg: 6px;  /* kartu, panel, modal */

  /* Bayangan (hanya elemen melayang) */
  --shadow-float: 0 8px 24px rgba(15, 23, 42, 0.12);

  /* Layout */
  --container: 1280px;
  --header-h:  64px;

  /* Motion */
  --ease: ease-out;
  --duration: 150ms;
}

[data-theme="dark"] {
  color-scheme: dark;

  --bg-canvas: #0b0f19;
  --bg-subtle: #111827;
  --bg-media:  #172033;

  --border:        #1e293b;
  --border-strong: #334155;

  --text-primary:   #f1f5f9;
  --text-secondary: #94a3b8;
  --text-muted:     #7b8ba3;

  --accent:       #f1f5f9;
  --accent-hover: #e2e8f0;
  --link:         #93c5fd;

  --sale:    #f87171;  --sale-bg:    rgba(248, 113, 113, 0.12);
  --success: #34d399;  --success-bg: rgba(52, 211, 153, 0.12);
  --warning: #fbbf24;  --warning-bg: rgba(251, 191, 36, 0.12);
  --rating:  #fbbf24;
}
```

**Catatan aksen:** untuk toko, aksen terbaik adalah **monokrom** (tombol utama hitam/slate) sehingga warna hanya datang dari foto produk. Bila merek butuh warna, pilih satu (navy, emerald, atau terracotta) dan pakai hanya untuk tombol utama dan tautan.

---

## 3. Geometri & Batas

| Elemen | Radius | Catatan |
|---|---|---|
| Kartu, panel, modal, drawer | `6px` | Maksimal |
| Tombol, input, select | `4px` | **Dilarang** pill / kapsul |
| Gambar produk | `4px` atau siku `0` | Konsisten di seluruh situs |
| Badge (Diskon, Baru, Habis) | `3px` | Hindari badge oval |
| Avatar ulasan | `50%` | Satu-satunya bentuk bulat |

* **Border:** `1px solid var(--border)`. Hover kartu produk: naik ke `--border-strong`, **tanpa** mengangkat atau membesarkan kartu.
* **Bayangan:** hanya untuk dropdown, mini-cart drawer, dan modal.
* ❌ Dilarang glow, neon, dan gradien dekoratif.

---

## 4. Tipografi & Harga

| Peran | Stack |
|---|---|
| Sans | `"Inter", "Plus Jakarta Sans", system-ui, sans-serif` |
| Serif (opsional, merek butik) | `"Newsreader", "Lora", Georgia, serif` hanya untuk judul besar |

### 4.1 Skala

| Peran | Ukuran | Weight | Catatan |
|---|---|---|---|
| Hero / H1 | 36–48px | 600 | `letter-spacing: -0.02em` |
| H2 (judul section) | 24–28px | 600 | |
| Nama produk (PDP) | 28–32px | 600 | |
| Nama produk (kartu) | 14–15px | 500 | maksimal 2 baris, `line-clamp: 2` |
| Harga (PDP) | 24px | 600 | `tabular-nums` |
| Harga (kartu) | 15px | 600 | `tabular-nums` |
| Body | 15–16px | 400 | `line-height: 1.6` |
| Caption / meta | 12–13px | 400–500 | `--text-secondary` |

### 4.2 Aturan Harga (Wajib)

| Aturan | Spesifikasi |
|---|---|
| **Tabular** | `font-variant-numeric: tabular-nums` pada semua harga |
| **Format** | Gunakan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })`. Jangan format manual |
| **Harga diskon** | Harga akhir `--sale` weight 600, harga asli di sebelahnya `--text-muted` dengan `text-decoration: line-through` |
| **Label diskon** | Badge teks, contoh `Hemat 25%`. Hanya tampilkan bila selisih nyata |
| **Rentang harga** | `Rp199.000 – Rp349.000` untuk produk berbagai varian |
| **Per unit** | Tampilkan harga per unit/ukuran bila relevan (`Rp45.000 / 100 ml`) |
| **Ongkir & pajak** | Nyatakan di PDP atau keranjang: "Termasuk PPN" / "Ongkir dihitung saat checkout" |

```html
<p class="price">
  <span class="price__now">Rp 224.250</span>
  <s class="price__was">Rp 299.000</s>
  <span class="badge badge--sale">Hemat 25%</span>
</p>
```

---

## 5. Tata Letak

* **Container:** maks `1280px`, di-center, padding samping `16px` (mobile), `24px` (tablet), `32px` (desktop).
* **Grid:** basis `4px`, kelipatan `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64`.
* **Jarak antar-section:** `64–96px` di beranda, `32–48px` di halaman fungsional.

### 5.1 Header

* Tinggi `64px`, sticky, border-bottom hairline.
* Isi: logo · navigasi kategori · pencarian · akun · keranjang (dengan jumlah item).
* **Bar pengumuman** di atas header (opsional): satu baris `13px`, latar `--bg-subtle`, satu pesan saja (contoh "Gratis ongkir untuk pembelian di atas Rp300.000"). Tanpa teks berjalan.

### 5.2 Footer

* Kolom tautan (Bantuan, Pengiriman & Retur, Tentang), kontak, metode pembayaran (logo monokrom kecil), blok berlangganan.
* Tautan kebijakan (privasi, syarat, retur) selalu ada.

---

## 6. Komponen Katalog

### 6.1 Kartu Produk

```
┌─────────────────┐
│  [foto 4:5]     │  ← badge di pojok kiri atas
│                 │
├─────────────────┤
│ Nama produk     │
│ Rp 224.250  s̶  │
│ ★ 4,8 (126)     │
└─────────────────┘
```

* Rasio foto **konsisten** (`4:5` untuk fashion, `1:1` untuk barang umum), `object-fit: cover`, latar `--bg-media`.
* Tanpa border pada gambar, teks di bawah gambar (gaya katalog) **atau** kartu berborder hairline. Pilih satu.
* Hover: foto kedua (bila ada) atau border naik ke `--border-strong`. Tanpa zoom berlebihan, tanpa bayangan.
* Seluruh kartu adalah satu tautan dengan area klik penuh.
* Tombol "Tambah ke keranjang" cepat hanya bila produk tanpa varian.

### 6.2 Grid Produk

| Breakpoint | Kolom |
|---|---|
| ≥ 1280px | 4 |
| 1024–1279px | 3–4 |
| 768–1023px | 3 |
| < 768px | 2 |

* Jarak antar-kartu `16–24px`. Paginasi atau tombol "Muat lebih banyak" (bukan scroll tak terbatas yang menghilangkan footer dan posisi).

### 6.3 Filter & Urutan

* **Desktop:** sidebar filter `240px` kiri (kategori, harga, ukuran, warna, rating) dengan grup yang bisa dilipat.
* **Mobile:** tombol "Filter" membuka drawer penuh dengan tombol "Terapkan (N hasil)".
* Filter aktif tampil sebagai **chip** radius `4px` yang bisa dihapus, plus tautan "Hapus semua".
* **Urutkan:** select sederhana (Terbaru, Harga terendah, Harga tertinggi, Terlaris, Rating).
* Tampilkan jumlah hasil: "48 produk".

### 6.4 Badge Produk

| Badge | Gaya |
|---|---|
| Baru | Latar `--bg-subtle`, border hairline, teks `--text-primary` |
| Hemat X% | Latar `--sale-bg`, teks `--sale` |
| Stok menipis | Latar `--warning-bg`, teks `--warning`, hanya bila stok benar-benar rendah |
| Habis | Latar `--bg-subtle`, teks `--text-muted`, foto diredupkan (`opacity: 0.6`) |

* Maksimal **satu badge** per kartu.
* ❌ Dilarang hitung mundur palsu, "terjual 99% hari ini", atau urgensi yang tidak nyata.

### 6.5 Ulasan & Rating

* Bintang `14px`, warna `--rating`, diikuti angka (`4,8`) dan jumlah (`126 ulasan`) sebagai teks, bukan hanya ikon.
* Ringkasan distribusi bintang (5 baris batang tipis hairline) di bagian ulasan PDP.

---

## 7. Halaman Produk (PDP)

```
┌───────────────────────────┬──────────────────────┐
│ Galeri (thumbnail + foto) │ Breadcrumb           │
│                           │ Nama produk          │
│                           │ Rating · SKU         │
│                           │ Harga                │
│                           │ Varian (warna/ukuran)│
│                           │ Jumlah + [Tambah]    │
│                           │ Pengiriman & Retur   │
└───────────────────────────┴──────────────────────┘
   Deskripsi · Spesifikasi · Ulasan · Produk terkait
```

### 7.1 Galeri

* Foto utama besar, thumbnail vertikal di kiri (desktop) atau carousel dengan indikator titik (mobile).
* Zoom saat hover/ketuk, panah keyboard antar-foto, `alt` deskriptif pada setiap foto.
* Minimal 3 foto: tampak depan, detail, dan konteks pemakaian.

### 7.2 Panel Beli

* Kolom kanan **sticky** di desktop, lebar `~440px`.
* **Varian:**
  * Warna: kotak/lingkaran sampel `32px` dengan nama warna terpilih ditulis ("Warna: Biru Navy").
  * Ukuran: tombol persegi `44px` radius `4px`. Varian habis dicoret diagonal **dan** diberi `aria-disabled`.
  * Tautan "Panduan ukuran" membuka modal tabel.
* **Jumlah:** stepper `− 1 +`, tinggi `40px`, batasi sesuai stok.
* **Tombol utama:** "Tambah ke keranjang", lebar penuh, tinggi `48px`. Satu tombol primer saja. Tombol "Beli sekarang" boleh sebagai secondary.
* **Info stok:** "Stok tersedia" atau "Sisa 3", teks `13px` dengan dot status.
* **Blok kepercayaan** di bawah tombol: estimasi tiba, kebijakan retur, garansi, dalam 2–3 baris ikon + teks `13px`.

### 7.3 Konten Bawah

* **Tab atau akordeon:** Deskripsi · Spesifikasi · Pengiriman & Retur · Ulasan.
* **Spesifikasi:** tabel dua kolom hairline.
* **Produk terkait:** satu baris 4 kartu, judul "Produk serupa".

### 7.4 Bar Beli Mobile

* Bar tetap di bawah layar (`64px`) berisi harga + tombol "Tambah ke keranjang", muncul saat tombol utama keluar dari layar.
* Hormati `env(safe-area-inset-bottom)`.

---

## 8. Keranjang & Checkout

### 8.1 Mini-Cart (Drawer)

* Drawer kanan `420px`, `--shadow-float`, dibuka setelah "Tambah ke keranjang".
* Isi: daftar item (foto `64px`, nama, varian, stepper, harga), subtotal, tombol "Lihat keranjang" (secondary) dan "Checkout" (primary).
* Progress gratis ongkir (opsional): garis `4px` hairline dengan teks "Tambah Rp75.000 lagi untuk gratis ongkir".

### 8.2 Halaman Keranjang

| Area | Spesifikasi |
|---|---|
| Daftar item | Foto `96px`, nama (tautan), varian, harga satuan, stepper, subtotal item rata kanan, tautan "Hapus" |
| Ringkasan | Kartu sticky di kanan (`~360px`): subtotal, diskon, ongkir, pajak, **total** |
| Kupon | Input satu baris + tombol "Pakai". Pesan sukses/gagal jelas di bawahnya |
| Item habis | Ditandai di tempat dengan teks "Stok habis" dan opsi hapus atau simpan untuk nanti |

* Perubahan jumlah memperbarui total tanpa memuat ulang halaman, dengan `aria-live="polite"`.
* Keranjang kosong: judul, satu kalimat, tombol "Mulai belanja".

### 8.3 Checkout

```
Info kontak → Alamat & pengiriman → Pembayaran → Tinjau & bayar
```

* **Maksimal 3–4 langkah**, stepper di atas dengan langkah aktif bergaris bawah.
* Tata letak dua kolom: formulir kiri, ringkasan pesanan kanan (sticky). Di mobile, ringkasan jadi akordeon di atas.
* **Checkout tamu** tersedia. Pembuatan akun opsional **setelah** pesanan.
* **Form:**
  * Label di atas field, `autocomplete` yang tepat (`name`, `tel`, `street-address`, `postal-code`).
  * Validasi inline saat blur, pesan spesifik.
  * Alamat Indonesia: provinsi, kota/kabupaten, kecamatan, kode pos, dengan pencarian bertahap.
* **Pengiriman:** daftar opsi kurir berbentuk radio-kartu (nama, estimasi tiba, ongkos rata kanan).
* **Pembayaran:** radio-kartu per metode (transfer bank/VA, e-wallet, kartu, COD bila ada). Logo monokrom kecil, penjelasan 1 baris.
* **Ringkasan:** item, subtotal, diskon, ongkir, pajak, **total** (ditebalkan, `tabular-nums`).
* **Tinjau:** tampilkan semua pilihan dengan tautan "Ubah" per bagian sebelum tombol "Bayar sekarang".
* Tombol bayar: nonaktif dan "Memproses…" saat submit, cegah klik ganda.
* **Halaman konfirmasi:** judul jelas ("Pesanan diterima"), nomor pesanan (mono, tombol salin), ringkasan, estimasi tiba, langkah berikutnya. ❌ Tanpa konfeti.
* Aturan tambahan alur pembayaran mengikuti [`DESIGN-fintech.md`](./DESIGN-fintech.md), bagian 8.

---

## 9. State & Interaksi

* **Transisi:** `150ms ease-out` pada warna, border, dan background saja.
* **Fokus keyboard:** `outline: 2px solid var(--text-primary); outline-offset: 2px`. Jangan dihapus.
* **Loading:** skeleton `--bg-subtle` dengan rasio yang sama dengan konten asli, mencegah layout shift.
* **Empty state:** pencarian tanpa hasil menampilkan kata kunci, saran ejaan, dan kategori populer.
* **Error stok:** bila stok berubah saat checkout, tampilkan item bermasalah dan opsi perbaikan, bukan pesan generik.
* **Notifikasi tambah keranjang:** drawer mini-cart atau toast `13px`, tanpa animasi memantul.
* Hormati `prefers-reduced-motion` dan `prefers-color-scheme`.

---

## 10. Responsif

| Breakpoint | Perilaku |
|---|---|
| ≥ 1280px | Grid 4 kolom, sidebar filter, panel beli sticky |
| 1024–1279px | Grid 3–4 kolom, filter tetap di sisi |
| 768–1023px | Grid 3 kolom, filter jadi drawer |
| < 768px | Grid 2 kolom, bar beli tetap di bawah, menu jadi drawer, ringkasan checkout jadi akordeon |

* Target sentuh minimal `44px`.
* Gambar selalu `max-width: 100%`, dengan atribut `width` dan `height` agar tidak menggeser tata letak.
* Halaman tidak boleh scroll menyamping.

---

## 11. Aksesibilitas & Performa

**Aksesibilitas**
* Kontras teks minimal WCAG AA (`4.5:1`). Warna `--sale`, `--warning`, dan `--rating` sudah dipilih versi gelap agar lolos di latar terang.
* Diskon, stok, dan status tidak boleh hanya dibedakan warna. Selalu sertakan teks.
* Setiap gambar produk punya `alt` deskriptif. Dekoratif memakai `alt=""`.
* Varian (warna, ukuran) dapat dipilih dengan keyboard dan dibacakan sebagai grup radio.
* Harga coret diberi teks tersembunyi: "Harga asli Rp299.000".
* Seluruh checkout dapat diselesaikan hanya dengan keyboard.

**Performa**
* Gambar responsif (`srcset`, `sizes`), format modern (WebP/AVIF), `loading="lazy"` di bawah lipatan.
* Gambar hero dan foto utama PDP dimuat prioritas (`fetchpriority="high"`).
* Hindari layout shift: tentukan rasio gambar dan tinggi skeleton.

---

## 12. Aturan untuk Agen AI

1. **Foto dulu.** UI harus netral supaya produk menonjol. Jangan menambah dekorasi.
2. **Harga selalu `tabular-nums`** dan diformat dengan `Intl.NumberFormat`.
3. **Satu aksen** (idealnya monokrom). Warna `--sale` hanya untuk harga diskon.
4. **Satu tombol primer per layar.**
5. **Jangan membuat urgensi palsu:** hitung mundur, "orang lain sedang melihat", atau stok bohongan.
6. **Semua state wajib:** default, hover, fokus, disabled, loading, habis stok, error, kosong.
7. **Rasio gambar konsisten** di seluruh grid.
8. **Bangun light dan dark** sekaligus bila dark diminta.
9. **Verifikasi** dengan checklist bagian 13.

---

## 13. Checklist Cepat

### ✅ Lakukan
- [ ] Kanvas putih bersih, foto produk dengan rasio konsisten
- [ ] Harga `tabular-nums`, diformat `Intl.NumberFormat`
- [ ] Harga coret + badge "Hemat X%" yang nyata
- [ ] Filter aktif tampil sebagai chip yang bisa dihapus
- [ ] Panel beli sticky di PDP, bar beli di mobile
- [ ] Ongkir, pajak, dan retur dinyatakan jelas
- [ ] Checkout tamu, maksimal 3–4 langkah
- [ ] Layar tinjau sebelum "Bayar sekarang"

### ❌ Hindari
- [ ] Tombol pill dan sudut bulat balon
- [ ] Gradien dan neon glow
- [ ] Hitung mundur palsu dan urgensi buatan
- [ ] Banner promosi berlapis dan teks berjalan
- [ ] Emoji sebagai ikon atau awalan label
- [ ] Scroll tak terbatas pada katalog
- [ ] Pop-up yang menutup produk saat halaman dimuat
- [ ] Wajib membuat akun sebelum membeli
- [ ] Konfeti pada halaman konfirmasi

---

*Preset: E-Commerce & Storefront · Versi 1.0*