# DESIGN.md - Flutter POS & UMKM Merchant (ala BukuWarung)

> **Referensi gaya:** BukuWarung · Aplikasi Kasir, Utang-Piutang & Operasional UMKM
> **Satu kalimat:** Header biru operasional yang tegas dengan kartu aksi cepat, grid utilitas merchant 3x2 di atas permukaan bersih `#FFFFFF`, daftar pengaturan berpemisah garis tipis, dan navigasi bawah 4 tab untuk pencatatan kas & transaksi cepat.

Dokumen ini memandu pengembangan antarmuka **aplikasi POS, kasir UMKM, pembukuan toko, dan operasional merchant di Flutter** agar cepat dipakai dengan satu tangan, mudah dibaca di kondisi pencahayaan toko, dan bebas dari dekorasi slop AI.

---

## 1. Prinsip Inti

1. **Utilitas di Atas Dekorasi:** Setiap elemen di layar beranda harus mempercepat aksi kasir (catat transaksi, atur nota, cek stok, terima tagihan).
2. **Satu Tangan & Target Sentuh Besar:** Semua baris menu, tile 3x2, dan tab navigasi minimal `48 dp` agar nyaman ditekan cepat di meja kasir.
3. **Angka Keuangan Jelas (`tabular-nums`):** Nominal Rupiah, piutang, dan jumlah stok wajib rata kanan dan memakai angka tabular.
4. **Bebas Gangguan Promo Melayang:** Hindari *floating badge* atau *popup* promosi yang menutupi daftar menu operasional.

---

## 2. Color Tokens

### Brand & Operasional
| Token | Hex | Penggunaan |
|---|---|---|
| Brand Blue | `#0080E6` | Header utama toko, ikon tab aktif, CTA primer |
| Blue Deep | `#0369A1` | State tekan tombol biru, aksen teks |
| Blue Soft | `#EFF6FF` | Latar sorotan ringan item aktif |
| Success | `#059669` | Status lunas, pemasukan, stok tersedia |
| Warning | `#D97706` | Jatuh tempo piutang, pengingat |
| Danger | `#DC2626` | Pengeluaran, utang menunggak, stok habis |

### Light Mode (Utama untuk Kasir/Toko)
| Token | Hex | Penggunaan |
|---|---|---|
| Background | `#F8FAFC` | Latar belakang layar & tile sekunder |
| Surface | `#FFFFFF` | Kartu utama, daftar menu, bottom navigation |
| Tile Surface | `#F1F5F9` | Latar tile grid 3x2 (`Atur Nota`, `Pengingat`, dll.) |
| Text Primary | `#0F172A` | Nama toko, judul seksi, nominal transaksi |
| Text Secondary | `#475569` | Label tile, subjudul status stok |
| Text Muted | `#64748B` | Tanggal nota, label tab non-aktif |
| Border | `#E2E8F0` | Pemisah baris (`Divider`), border kartu |

### Dark Mode
| Token | Hex | Penggunaan |
|---|---|---|
| Background | `#0B1120` | Latar belakang aplikasi |
| Surface | `#111827` | Kartu utama & daftar menu |
| Tile Surface | `#1E293B` | Latar tile grid 3x2 |
| Text Primary | `#F8FAFC` | Teks utama & nominal |
| Text Secondary | `#94A3B8` | Teks pendukung |
| Border | `#1F2937` | Garis pemisah & border kartu |
| Blue Accent | `#38BDF8` | Aksen interaktif di mode gelap |

---

## 3. Tipografi & Angka

Font utama: **Inter** atau **Plus Jakarta Sans**.

| Gaya | Ukuran | Bobot | Penggunaan |
|---|---:|---|---|
| Nominal Utama | 22–26 sp | Bold | Total penjualan, saldo kas, total utang |
| AppBar Title | 17–18 sp | Semibold | Nama toko (`Jingga Digital`) |
| Section Title | 15–16 sp | Semibold | Judul seksi (`Jelajahi fitur`, `Daftar Transaksi`) |
| List Title | 14–15 sp | Medium | Baris menu (`Bantuan`, `Menu Stok`, `Buat Toko Online`) |
| Tile Label | 12–13 sp | Medium | Label ikon grid 3x2 |

- Wajib aktifkan `FontFeature.tabularFigures()` pada seluruh nominal Rupiah (`Rp 125.000`), jumlah stok, dan nomor nota.

---

## 4. Tata Letak & Komponen Khas

1. **Header Toko Biru + Kartu Aksi Cepat:**
   - AppBar biru `#0080E6` dengan ikon menu/drawer dan nama toko di kiri.
   - Di bawahnya terdapat kartu putih (`radius: 8 dp`) untuk CTA penting (mis. verifikasi rekening, ringkasan kas harian) dengan ikon panah kanan `->`.
2. **Grid Fitur Merchant (3x2):**
   - 3 kolom x 2 baris tile berlatar `#F8FAFC` / `#F1F5F9` (`radius: 8 dp`), padding `12 dp`, ikon di tengah, dan label 1–2 kata di bawahnya.
3. **Daftar Menu Operasional (Full-Width List):**
   - Baris tinggi minimal `52 dp` dengan pemisah `Divider(height: 1, color: #E2E8F0)`, ikon monokrom/semantik `20 dp` di kiri, teks status jelas (contoh: `Menu Stok: Aktif / Tidak Aktif`), dan chevron di kanan.
4. **Bottom Navigation Bar (4 Tab):**
   - 4 destinasi utama operasional: `Utang`, `Transaksi`, `Pembayaran`, `Lainnya`.
   - Latar putih `#FFFFFF` dengan border atas `1 dp solid #E2E8F0` dan warna aktif `#0080E6`.

---

## 5. Aturan Anti-Slop untuk Agen AI

1. **DILARANG menaruh banner promo berkedip atau tombol melayang menutupi daftar menu.**
2. **DILARANG gradien ungu-neon atau glassmorphism** pada kartu kasir; utamakan kontras tinggi agar mudah dibaca di layar HP toko.
3. **DILARANG emoji prefix** pada label menu, judul nota, atau tombol aksi; gunakan ikon vektor stroke tipis yang konsisten.
4. **Wajib jaga keterbacaan nominal:** Format angka Indonesia (`Rp 150.000`) konsisten dengan `tabular-nums` dan warna status jelas (hijau pemasukan, merah utang/pengeluaran).
