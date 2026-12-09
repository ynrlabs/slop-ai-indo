# DESIGN.md - Flutter Fintech & Digital Banking (ala blu by BCA Digital)

> **Referensi gaya:** blu by BCA Digital · Aplikasi Perbankan & Keuangan Mobile Modern
> **Satu kalimat:** Header toska-cyan segar dengan switcher mode atas (`Tracker`, `Home`, `Portfolio`), sheet putih membulat di bagian atas, kartu saldo dengan sensor privasi dan 4 aksi cepat (`QRIS`, `Transfer`, `E-Wallet`), serta tombol mengambang biru royal untuk transaksi instan.

Dokumen ini memandu pengembangan antarmuka **aplikasi fintech, e-wallet, tabungan digital, dan manajemen keuangan di Flutter** yang menumbuhkan rasa aman, rapi, dan bebas pola slop AI.

---

## 1. Prinsip Inti

1. **Privasi & Kejelasan Saldo Utama:** Nominal saldo wajib memiliki tombol toggle mata (tampil/sembunyikan `Rp ••••••••`) dan memakai angka `tabular-nums`.
2. **Hierarki Tenang & Terstruktur:** Gunakan sheet putih bersih di atas header cyan agar mata pengguna langsung tertuju pada kartu akun dan aksi transfer/QRIS.
3. **Konfirmasi Finansial Aman:** Aksi transfer, QRIS, dan pinjaman wajib melalui *bottom sheet* konfirmasi yang jelas tanpa animasi berlebihan.
4. **Mode Terang & Gelap Konsisten:** Kedua tema menjaga kontras angka dan status transaksi tetap tajam.

---

## 2. Color Tokens

### Brand & Keuangan
| Token | Hex | Penggunaan |
|---|---|---|
| Brand Cyan / Teal | `#1DB5B0` | Header atas (`Tracker / Home / Portfolio`), badge tier |
| Cyan Deep | `#0E7490` | Aksen teks di atas tint cyan, kartu insight |
| Royal Blue | `#1E40AF` | Tombol utama `Transaksi`, CTA finansial primer |
| Royal Blue Bright | `#2563EB` | Indikator tab aktif, border fokus |
| Emerald | `#058A5E` | Kartu deposito/tabungan, badge `Free`, status berhasil |
| Deep Plum | `#7A125C` | Kartu produk kredit/pinjaman khusus (opsional) |

### Light Mode
| Token | Hex | Penggunaan |
|---|---|---|
| Background | `#FFFFFF` | Kanvas utama di dalam sheet putih |
| Surface Card | `#FFFFFF` | Kartu saldo carousel dengan border tipis |
| Surface Subtle | `#F1F5F9` | Kotak nominal saldo, latar ikon non-aktif |
| Text Primary | `#0F172A` | Nominal saldo, nama pengguna, judul kartu |
| Text Secondary | `#475569` | Label aksi (`Transfer`, `QRIS`), teks kosong |
| Text Muted | `#64748B` | Label seksi uppercase (`SPESIAL UNTUKMU`, `TRANSAKSI FAVORIT`) |
| Border | `#E2E8F0` | Border kartu saldo, garis pemisah |

### Dark Mode
| Token | Hex | Penggunaan |
|---|---|---|
| Background | `#09111A` | Kanvas utama aplikasi |
| Surface Card | `#111C28` | Kartu saldo & bottom sheet |
| Surface Subtle | `#192736` | Kotak nominal saldo & input |
| Text Primary | `#F1F5F9` | Nominal saldo & judul |
| Text Secondary | `#94A3B8` | Label aksi & keterangan |
| Border | `#233547` | Border kartu & divider |
| Cyan Accent | `#2DD4BF` | Aksen header & status aktif |

---

## 3. Tipografi & Angka

Font utama: **Plus Jakarta Sans** atau **Inter**.

| Gaya | Ukuran | Bobot | Penggunaan |
|---|---:|---|---|
| Saldo Utama | 24–28 sp | Bold | Nominal rekening (`Rp 12.450.000`) |
| Nama / Sapaan | 16–18 sp | Semibold | Nama pemegang akun |
| Section Label | 12–13 sp | Bold | Label uppercase (`SPESIAL UNTUKMU`, `TRANSAKSI FAVORIT`) |
| Card Title | 14–15 sp | Semibold | Judul produk deposito / insight |
| Action Label | 11–12 sp | Medium | Label 4 aksi kartu (`bluLoyalty`, `E-Wallet`, `Transfer`, `QRIS`) |

- Wajib aktifkan `FontFeature.tabularFigures()` pada seluruh nominal saldo, bunga (`5,5% p.a.`), dan timer promo.

---

## 4. Tata Letak & Komponen Khas

1. **Top Switcher Header (`Tracker` · `Home` · `Portfolio`):**
   - Latar cyan `#1DB5B0` dengan 3 tombol switcher horizontal; tab aktif memakai latar putih solid `#FFFFFF` (`radius: 20 dp` hanya pada switcher kapsul ringkas).
   - Di bawahnya terdapat *body sheet* putih dengan `borderRadius: BorderRadius.vertical(top: Radius.circular(20))`.
2. **Sub-Header Profil & Tab (`Akun` / `Kartu`):**
   - Avatar inisial, pill tier pengguna, ikon bantuan/cs & notifikasi di kanan.
   - Tab underline `Akun` dan `Kartu` dengan indikator garis biru `#1E40AF` (`2 dp`).
3. **Kartu Saldo Carousel + 4 Aksi Cepat:**
   - Kartu putih ber-border `1 dp solid #E2E8F0` (`radius: 12 dp`), di dalamnya kotak abu-abu lembut `#F1F5F9` untuk nama akun, tombol mata privasi, dan nominal `Rp ••••••••`.
   - Bagian bawah kartu berisi 4 tombol ikon sejajar (`Loyalty`, `E-Wallet`, `Transfer`, `QRIS`), diikuti indikator titik halaman di bawah kartu.
4. **Horizontal Product Highlight Cards:**
   - Kartu berwarna solid gelap/kaya (`#0E5A6D`, `#058A5E`, `#7A125C`, `radius: 12 dp`) dengan teks putih kontras tinggi untuk penawaran deposito atau insight bulanan.
5. **Transaksi Favorit & Floating Action Button:**
   - Tombol `+` berbentuk lingkaran dengan border putus-putus (`1.5 dp dashed #CBD5E1`) untuk menambah transaksi favorit.
   - Tombol `Transaksi` di kanan bawah memakai latar `#1E40AF`, teks putih, dan ikon transfer/dompet yang jelas.

---

## 5. Aturan Anti-Slop untuk Agen AI

1. **DILARANG emoji di judul seksi** (jangan menulis `SPESIAL UNTUKMU ✨` atau `PROMO 🎉`); gunakan tipografi bersih atau ikon SVG monokrom.
2. **DILARANG menampilkan saldo tanpa opsi sembunyikan** pada layar beranda aplikasi keuangan.
3. **DILARANG gradien neon atau bayangan menyala** di sekitar kartu saldo; gunakan border `1 dp` dan elevasi tipis.
4. **Wajib kontras WCAG AA:** Pastikan teks putih di atas kartu produk berwarna (`#0E5A6D`, `#058A5E`, `#7A125C`) memiliki kontras minimal `4.5:1`.
