# KejarASN Flutter — DESIGN.md

> **Referensi gaya:** KejarASN Mobile · Civic Blue EdTech (berdasarkan referensi antarmuka aktual)
> **Satu kalimat:** Header biru langit cerah yang tenang untuk area profil/gamifikasi, kanvas tubuh abu-abu biru terang `#F4F7FB`, kartu putih dengan border tipis, grid menu 4x2 berikon semantik, dan kartu target formasi berbasis angka `tabular-nums`.

Dokumen ini mendefinisikan sistem visual untuk **KejarASN Flutter**. Panduan ini hanya mengatur tampilan, token warna, tipografi, dan komponen UI tanpa mengubah logika bisnis atau alur aplikasi yang sudah ada.

---

## 1. Prinsip Inti

1. **Ramah, fokus, dan kredibel:** Biru langit sipil sebagai warna utama memberi kesan resmi sekaligus modern tanpa dekorasi kekanak-kanakan.
2. **Konten & progres di depan:** Simulasi CAT, materi belajar, dan peluang formasi selalu menjadi pusat perhatian.
3. **Gamifikasi yang tenang:** Chip level, XP, rank, dan diamond diletakkan ringkas di header biru dengan latar transparan lembut agar tidak mendominasi isi layar.
4. **Mode terang & gelap setara:** Kedua tema dirancang eksplisit dengan kontras WCAG AA yang terjaga.
5. **Mobile-first & aman di semua layar:** Hormati *safe area*, *text scaling*, dan target sentuh minimal `48 dp`.

---

## 2. Arah Visual

- **Header Atas Biru Langit (`#1565C0` -> `#1E88E5`):** Menampung identitas ujian (`CPNS`), status (`Pro Aktif`), notifikasi, avatar, chip gamifikasi ringkas, progress bar XP emas, kolom pencarian putih, sapaan, dan CTA utama (`Mulai latihan cepat`).
- **Kanvas Tubuh Terang (`#F4F7FB`):** Latar bersih dengan kartu putih `#FFFFFF` ber-border tipis `#E2E8F0` (`1 dp`) dan sudut terkendali (`8–12 dp`).
- **Grid Menu Layanan 4x2:** Ikon persegi (`48 dp`) dengan latar tint semantik sangat lembut (biru, hijau zamrud, oranye hangat, slate) dan label 1 kata di bawahnya.
- **Kartu Target Formasi Aktif:** Menampilkan instansi, jabatan, cincin progres peluang (`8%`), dan rincian skor `TWK / TIU / TKP` dengan `tabular-nums`.

---

## 3. Color Tokens

### Brand & Header
| Token | Hex | Penggunaan |
|---|---|---|
| Brand Blue | `#1565C0` | Biru utama header, teks CTA primer, ikon aktif |
| Sky Blue | `#1E88E5` | Gradasi terang header, aksen progres & tautan |
| Blue Soft | `#EFF6FF` | Latar kontainer ikon biru & sorotan lembut |
| Gold XP | `#F59E0B` | Bar progres XP, ikon level/mahkota |
| Emerald | `#059669` | Ikon Tes IQ, status lulus / positif |
| Amber / Copper | `#C2410C` | Ikon Journey / SKB, penanda hangat |

### Light Mode
| Token | Hex | Penggunaan |
|---|---|---|
| Background | `#F4F7FB` | Latar utama halaman |
| Surface | `#FFFFFF` | Kartu, kolom pencarian, bottom navigation bar |
| Surface Subtle | `#F1F5F9` | Indikator tab aktif, latar trek progres |
| Text Primary | `#0F172A` | Judul seksi, nama instansi, angka utama |
| Text Secondary | `#475569` | Subjudul kartu, label menu |
| Text Muted | `#64748B` | Caption, label meta |
| Border | `#E2E8F0` | Hairline kartu, kotak skor, pembatas bottom bar |
| Success | `#059669` | Status lulus / benar |
| Warning | `#D97706` | Peringatan / ragu-ragu |
| Error | `#DC2626` | Nilai di bawah ambang batas / error |

### Dark Mode
| Token | Hex | Penggunaan |
|---|---|---|
| Background | `#0B1220` | Latar utama aplikasi |
| Surface | `#111A2E` | Kartu utama, bottom sheet |
| Surface Secondary | `#18233A` | Panel sekunder, kotak skor |
| Text Primary | `#F1F5F9` | Teks utama |
| Text Secondary | `#94A3B8` | Teks pendukung |
| Border | `#24324D` | Pembatas kartu dan input |
| Blue Accent | `#60A5FA` | Aksen interaktif di mode gelap |
| Gold XP | `#FBBF24` | Bar XP & badge level |
| Success | `#34D399` | Status positif |
| Warning | `#FBBF24` | Peringatan |
| Error | `#F87171` | Error / skor kurang |

### Aturan Warna
- Warna biru langit pada area luas **hanya** digunakan untuk header utama beranda; area konten utama tetap memakai kanvas netral terang `#F4F7FB` (atau `#0B1220` di mode gelap).
- Tombol CTA utama di dalam header biru memakai latar putih `#FFFFFF` dengan teks biru `#1565C0` agar kontras tajam.
- Angka skor di bawah ambang batas pada kartu formasi memakai `#DC2626` dengan `tabular-nums`.

---

## 4. Tipografi

Font utama: **Inter** atau **Plus Jakarta Sans** (fallback ke system sans-serif).

| Gaya | Ukuran | Bobot | Penggunaan |
|---|---:|---|---|
| Hero Title | 22–24 sp | Bold | Sapaan utama di header biru |
| Display / Score | 24–28 sp | Bold | Persentase peluang, hasil skor CAT |
| Section Title | 17–18 sp | Semibold | Judul seksi (`Menu Layanan`) |
| Card Title | 14–15 sp | Semibold | Judul kartu (`Simulasi CAT`, `Belajar & Materi`) |
| Body | 14 sp | Regular | Deskripsi singkat & isi soal CAT |
| Supporting / Chip | 11–12 sp | Medium | Label menu 4x2, badge XP/Level |

- Wajib aktifkan `FontFeature.tabularFigures()` (`tabular-nums`) untuk seluruh angka XP, timer CAT, persentase peluang, dan rincian skor TWK/TIU/TKP.

---

## 5. Tata Letak, Spasi, & Geometri

Gunakan ritme spasi kelipatan **4 dp / 8 dp**:
- Padding horizontal layar: `16 dp`.
- Jarak antar kartu / seksi: `12–16 dp`.
- Padding internal kartu: `14–16 dp`.
- Radius sudut:
  - `6–8 dp` untuk tombol aksi, chip gamifikasi, dan kotak skor.
  - `10–12 dp` untuk kartu fitur, kolom pencarian, dan ikon menu 4x2.
- Tinggi minimum elemen interaktif (tombol, input pencarian, item nav): `48 dp`.
- Utamakan border hairline `1 dp` dibanding bayangan tebal (`elevation: 0` atau bayangan sangat tipis `0 1px 3px rgba(15, 23, 42, 0.04)`).

---

## 6. Komponen Utama

1. **Header Beranda (Blue Hero):**
   - Hormati `SafeArea` atas.
   - Baris atas: badge kategori (`CPNS`), status (`Pro Aktif`), tombol notifikasi, avatar.
   - Baris gamifikasi: chip transparan `rgba(255, 255, 255, 0.16)` dengan border `rgba(255, 255, 255, 0.22)` dan bar XP tipis warna `#F59E0B`.
   - Kolom pencarian putih solid dengan ikon cari di kiri dan tombol filter di kanan.
   - Judul sapaan + tombol putih `Mulai latihan cepat` (`8 dp` radius, tanpa kapsul penuh jika di dalam kartu aksi; konsisten di seluruh layar).
2. **Kartu Aksi Cepat (2 Kolom):**
   - 2 kartu sejajar (`Simulasi CAT` dan `Belajar & Materi`) dengan kotak ikon `36 dp` tint biru lembut di kiri atas.
3. **Grid Menu Layanan (4x2):**
   - 4 kolom x 2 baris di dalam satu kartu putih bersih.
   - Tiap item berisi kotak ikon `48 dp` (`10 dp` radius, border `1 dp`) dan label singkat di bawahnya.
4. **Kartu Target Formasi Aktif:**
   - Baris kiri: instansi & jabatan target.
   - Tengah: `CircularProgressIndicator` / ring peluang (`8% PELUANG`).
   - Kanan: 3 baris ringkas (`TWK`, `TIU`, `TKP`) dengan kotak border tipis dan angka `tabular-nums`.
5. **Bottom Navigation Bar:**
   - 5 tab (`Beranda`, `Belajar`, `Tryout`, `Misi & Liga`, `Profil`) di atas latar putih dengan border atas `1 dp solid #E2E8F0`.
   - Tab aktif ditandai latar pill lembut `#F1F5F9` / `#EFF6FF` dan ikon solid `#0F172A` / `#1565C0`.

---

## 7. Aturan Anti-Slop untuk Agen AI

1. **DILARANG gradien ungu-pink neon** atau efek glow pada chip gamifikasi.
2. **DILARANG emoji prefix** pada judul kartu, label menu, atau tombol CTA; gunakan ikon vektor monokrom/semantik (Material Symbols / Lucide / custom SVG).
3. **DILARANG menimpa logika bisnis:** Pertahankan state management, routing, dan skema data yang sudah ada di proyek Flutter.
4. **Wajib kontras WCAG AA:** Pastikan teks di atas header biru memakai putih `#FFFFFF` (atau `#E2E8F0` untuk sub-label) dan teks di atas kartu putih memakai `#0F172A` / `#475569`.
