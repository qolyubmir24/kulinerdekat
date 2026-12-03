# DESIGN — KulinerDekat

> **Versi:** 1.0.0
> **Pendekatan:** Mobile-first, peta sebagai kanvas utama, daftar sebagai pendamping
> **Dokumen terkait:** [PRD.md](./PRD.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [API.md](./API.md)

---

## 1. Identitas

| Elemen | Nilai |
|---|---|
| Nama | **KulinerDekat** |
| Tagline | "Temukan yang dekat, pahami yang ramai." |
| Nada suara | Ramah, ringkas, tidak teknis ("3 tempat makan dalam 250 m") |
| Kesan | Hangat (kuliner) + presisi (peta/data) |
| Bahasa | Indonesia |

**Prinsip desain**

1. **Peta dulu, teks kemudian** — informasi spasial tampil tanpa harus membaca.
2. **Satu keputusan per layar** — cari terdekat *atau* lihat pola, jangan bersaing.
3. **Jujur soal data** — tampilkan "jam buka tidak tersedia", "belum ada ulasan", dan waktu komputasi analisis.
4. **Ramah sentuhan** — target minimal 44×44 px, bottom sheet, bukan dropdown kecil.

---

## 2. Design Token

### 2.1 Warna

**Brand**

| Token | Hex | Pemakaian |
|---|---|---|
| `--color-primary-50` | `#FFFBEB` | latar chip aktif |
| `--color-primary-100` | `#FEF3C7` | highlight |
| `--color-primary-500` | `#F59E0B` | aksi utama, marker aktif |
| `--color-primary-600` | `#D97706` | hover, teks di atas putih |
| `--color-primary-700` | `#B45309` | pressed |
| `--color-accent-500` | `#14B8A6` | elemen sekunder (toggle layer) |
| `--color-accent-600` | `#0D9488` | teks aksen |

**Netral**

| Token | Hex | Pemakaian |
|---|---|---|
| `--color-bg` | `#FFFFFF` | latar utama |
| `--color-surface` | `#F8FAFC` | kartu, panel |
| `--color-border` | `#E2E8F0` | garis 1 px |
| `--color-text` | `#0F172A` | teks utama |
| `--color-muted` | `#64748B` | teks sekunder |
| `--color-inverse` | `#FFFFFF` | teks di atas gelap |

**Semantik**

| Token | Hex | Pemakaian |
|---|---|---|
| `--color-success` | `#16A34A` | badge "Buka" |
| `--color-warning` | `#D97706` | akurasi rendah, data usang |
| `--color-danger` | `#DC2626` | error, "Tutup" |
| `--color-info` | `#0284C7` | info analisis |

**Skala kepadatan (hotspot)** — divergen `YlOrRd`

| Kelas | Hex | Arti |
|---|---|---|
| Kelas 1 (sepi ekstrem) | `#E0F2FE` | ≤ P10 |
| Kelas 2 (sepi) | `#BAE6FD` | ≤ P25 |
| Kelas 3 (normal) | `#FEF3C7` | P25–P75 |
| Kelas 4 (padat) | `#FD8D3C` | P75–P90 |
| Kelas 5 (hotspot) | `#E31A1C` | ≥ P90 |
| Aksen hotspot | `#800026` | garis klaster |
| Aksen sepi | `#0369A1` | garis klaster sepi (jika ditampilkan) |

> Rasio kontras: teks di atas semua kelas warna memakai `#0F172A` pada kelas 1–3 dan `#FFFFFF` pada kelas 4–5. Diuji ≥ 4.5:1.

**Pin kategori (peta)** — satu warna per kategori, dipakai pin Leaflet dan titik di kartu

| Token | Hex | Kategori |
|---|---|---|
| `--color-cat-restoran` | `#F59E0B` | Restoran |
| `--color-cat-kafe` | `#14B8A6` | Kafe |
| `--color-cat-cepat-saji` | `#EF4444` | Cepat Saji |
| `--color-cat-warung` | `#22C55E` | Warung |
| `--color-cat-toko-kue` | `#EC4899` | Toko Kue |
| `--color-cat-food-court` | `#8B5CF6` | Food Court |
| `--color-cat-lainnya` | `#64748B` | Lainnya |

> Warna pin bukan satu-satunya pembeda: kartu selalu menampilkan label kategori teks (WCAG 1.4.1).

### 2.2 Tipografi

| Peran | Font | Ukuran / Line-height | Weight |
|---|---|---|---|
| Display | Plus Jakarta Sans | 32/38 px | 700 |
| H1 | Plus Jakarta Sans | 24/32 px | 700 |
| H2 | Plus Jakarta Sans | 20/28 px | 600 |
| Body | Plus Jakarta Sans | 15/24 px | 400 |
| Body-strong | Plus Jakarta Sans | 15/24 px | 600 |
| Caption | Plus Jakarta Sans | 13/18 px | 500 |
| Micro | Plus Jakarta Sans | 11/16 px | 500 |
| Angka data | Plus Jakarta Sans (tabular-nums) | — | 600 |

Fallback: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.

### 2.3 Spasi, Radius, Bayangan

```
spacing: 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 56, 72  (px)
```

| Token | Nilai | Pemakaian |
|---|---|---|
| `--radius-sm` | 6 px | chip, input |
| `--radius-md` | 10 px | tombol, kartu kecil |
| `--radius-lg` | 16 px | panel, bottom sheet |
| `--radius-full` | 9999 px | FAB, avatar |
| `--shadow-sm` | `0 1px 2px rgb(15 23 42 / .06)` | kartu |
| `--shadow-md` | `0 4px 12px rgb(15 23 42 / .10)` | panel mengambang |
| `--shadow-lg` | `0 12px 32px rgb(15 23 42 / .18)` | bottom sheet |
| `--z-map` | 0 | peta |
| `--z-overlay` | 10 | kontrol peta |
| `--z-panel` | 20 | sidebar/bottom sheet |
| `--z-toast` | 50 | notifikasi |

### 2.4 Breakpoint

| Nama | Lebar | Layout |
|---|---|---|
| `sm` | ≥ 640 px | daftar 1 kolom |
| `md` | ≥ 768 px | daftar 2 kolom (tanpa peta besar) |
| `lg` | ≥ 1024 px | **split view**: panel 400 px + peta |
| `xl` | ≥ 1280 px | panel 440 px + peta |

---

## 3. Layout

### 3.1 Desktop (≥ 1024 px) — Split View

```
┌──────────────────────────────────────────────────────────────┐
│ Header 64px: logo · tab (Terdekat | Hotspot) · profil        │
├───────────────────┬──────────────────────────────────────────┤
│ Panel 400px       │ Peta                                      │
│ ┌───────────────┐ │  ┌──────────────────────────────┐        │
│ │ Search/Filter │ │  │ Layer toggle (kanan atas)    │        │
│ │ radius slider │ │  └──────────────────────────────┘        │
│ ├───────────────┤ │                                          │
│ │ PlaceCard     │ │        ● marker POI                      │
│ │ PlaceCard     │ │        ◉ posisi saya                     │
│ │ PlaceCard ... │ │                                          │
│ │ (scroll)      │ │  ┌──────────────────────────────┐        │
│ └───────────────┘ │  │ Legenda (kiri bawah)         │        │
│                   │  └──────────────────────────────┘        │
└───────────────────┴──────────────────────────────────────────┘
```

- Header transparan di atas peta? **Tidak** — header solid agar kontrol tidak tertutup marker.
- Panel dapat digulir independen; peta tetap penuh tinggi viewport (`100dvh - 64px`).
- Marker di-hover → kartu terkait diberi border `--color-primary-500` dan di-*scroll into view*.

### 3.2 Mobile (< 1024 px) — Peta + Bottom Sheet

```
┌─────────────────────┐
│ Header 56px         │
├─────────────────────┤
│                     │
│      PETA           │
│   ◉ (posisi saya)   │
│                     │
│  [Lokasi] [Layer]   │  ← FAB kanan bawah
├─────────────────────┤
│ ═══  (drag handle)  │
│ 42 tempat dalam 1km │
│ PlaceCard           │
│ PlaceCard           │
└─────────────────────┘
```

Snap point bottom sheet:

| State | Tinggi | Isi |
|---|---|---|
| Peek | 25% | judul hasil + 1 kartu + drag handle |
| Half | 55% | daftar 4–6 kartu |
| Full | 90% | daftar + filter |

Transisi 220 ms `cubic-bezier(.32,.72,0,1)`. Peta tetap bisa digeser saat sheet di *peek*.

### 3.3 Halaman Hotspot

```
┌──────────────────────────────────────────────────────────────┐
│ Header: logo · tab · profil                                  │
├──────────────────────────────────────────────────────────────┤
│ StatsStrip: 18.432 POI · 241 sel hotspot · 604 sel sepi      │
│             · 14 klaster · 5,86 km² · dihitung 30 Nov       │
├──────────────────────────────────────────────────────────────┤
│ Peta (100%) + legenda 5 kelas + toggle Marker/Grid/Hotspot   │
│                                                              │
│ Panel kanan (klik klaster): nama kawasan, jumlah POI,        │
│ kepadatan, kategori dominan, top 5 tempat                    │
└──────────────────────────────────────────────────────────────┘
```

### 3.4 Halaman Detail Tempat

```
┌──────────────────────────────────────────────────────────────┐
│ Header: ← Kembali ke peta                    KulinerDekat     │
├──────────────────────────────────────────────────────────────┤
│ ● Kafe                                                       │
│ Kopi Klotok                                 [Rute] [Simpan]  │
│ Jl. Kaliurang KM 5, Sleman                                   │
│ [Buka sekarang] ★ 4,6 (18 ulasan) · 1,2 km dari lokasi kamu   │
├───────────────────────────────┬──────────────────────────────┤
│ Jadwal buka (Senin–Minggu)    │ Lokasi (mini-map)            │
│ Senin      08.00–22.00        │        ● pin kategori        │
│ …                             │ Buka di Google Maps          │
│ Kontak (telepon/website)      │                              │
│ Ulasan pengguna               │                              │
│ Sumber data                   │                              │
└───────────────────────────────┴──────────────────────────────┘
```

| Aturan | Detail |
|---|---|
| Lebar konten | Maks. `64rem`, padding 16 px; dua kolom ≥ 1024 px, satu kolom di mobile |
| Jam buka | Satu baris per hari; format `08.00–22.00` (titik), hari tanpa jadwal → "Tutup" |
| Status buka | Badge hanya tampil bila `is_open_now` bukan `null`; `null` ≠ tutup |
| Jarak | Hanya tampil bila `?lat=&lng=` tersedia; format sama dengan PlaceCard |
| Aksi utama | `Rute` = tautan eksternal Google Maps (`target="_blank"`, `rel="noopener noreferrer"`) |
| Favorit | Tombol hati di kartu dan detail. Tamu diarahkan ke `/masuk` dengan `next` yang menyimpan URL detail. Untuk pengguna yang masuk, ikon berubah saat request dikirim dan kembali ke status sebelumnya jika gagal. |
| Mini-map | Leaflet dimuat dinamis (`ssr:false`), tanpa zoom control & scroll wheel, attribution tetap tampil |
| 404 | Id tidak valid/tidak aktif → halaman "Tempat tidak ditemukan" + tautan kembali ke peta |

---

## 4. Komponen

### 4.1 PlaceCard

```
┌────────────────────────────────────────────┐
│ Nama Tempat                     [♡]        │
│ ● Kafe · ★ 4,6 (18) · 212 m                │
│ Jl. Kaliurang KM 5, Sleman                 │
│ [Buka]  Rp  ·  ▸                           │
└────────────────────────────────────────────┘
```

| Properti | Aturan |
|---|---|
| Tinggi minimum | 96 px |
| Nama | 1 baris, `truncate` |
| Rating | Sembunyikan bila `count = 0` → teks "Belum ada ulasan" |
| Jarak | Format: `< 1000 m` → "212 m"; `≥ 1000` → "1,2 km" (koma desimal) |
| Badge buka | `Buka` (hijau) / `Tutup` (merah) / tidak tampil bila `null` |
| Foto | Opsional; placeholder gradien amber bila `null` |
| State | default, hover (shadow-md), selected (ring 2 px amber) |
| Aksi | Klik badan kartu → sorot marker; panah kanan → halaman detail |

### 4.2 CategoryChips

- Horizontal scroll di mobile, wrap di desktop.
- Chip aktif: latar `primary-50`, border `primary-500`, teks `primary-700`.
- Multi-select; chip "Semua" mereset pilihan.
- Menampilkan jumlah hasil aktif di ujung baris: "12 hasil".

### 4.3 RadiusSlider

- Rentang 250 m – 5.000 m, langkah 250 m.
- Label dinamis: "Radius 1 km".
- Nilai disimpan di URL (`?radius=1000`).
- Debounce 300 ms sebelum request.

### 4.4 LocateButton (FAB)

- Posisi: kanan bawah, 16 px dari tepi (mobile: di atas bottom sheet peek).
- Ukuran 56×56 px.
- State: idle (ikon crosshair) → loading (spinner) → active (ikon terisi).
- Klik saat aktif → re-scan lokasi.
- `aria-label="Gunakan lokasi saya"`, `aria-live` untuk hasil.

### 4.5 LayerToggle

Segmented control vertikal di kanan atas peta:

```
[ Marker ]
[ Kepadatan ]
[ Hotspot ]
```

- Ketiganya bisa aktif bersamaan. Urutan dari bawah ke atas: grid, batas dan label klaster, pin tempat makan, lalu penanda lokasi pengguna.
- Ikon dan label dengan tooltip desktop. Status tiap tombol diumumkan lewat `aria-pressed`.
- Terdekat membuka peta dengan Marker aktif. Hotspot membuka peta dengan Kepadatan dan Hotspot aktif. Jika Marker diaktifkan di halaman Hotspot, peta menampilkan hingga 20 tempat dalam radius 1 km dari pusat peta. Klik pin untuk membuka detail tempat.
- Tombol Marker mengatur pin tempat makan. Penanda lokasi pengguna tetap terlihat selama lokasi tersedia.

### 4.6 HotspotLegend

```
Kepadatan kuliner per 500 m
[■] ≤ 1 POI   (sepi)
[■] 2–4
[■] 5–8
[■] 9–11
[■] ≥ 12      (hotspot)
Sumber: Overture + OSM · dihitung 30 Nov 2026
```

- Selalu tampil saat layer kepadatan aktif.
- Rentang ditulis sebagai jumlah POI bulat. Kelas yang tidak punya rentang tersendiri karena persentil berimpit ditandai dengan `—` dan label aksesibel.
- Legenda dapat diringkas agar pengguna ponsel bisa melihat lebih banyak area peta.
- Klik legenda → highlight kelas terkait di peta (opsional).

### 4.7 ClusterPanel

Kartu tampil di kanan peta pada desktop dan di bawah peta pada ponsel. Pilih klaster dari nama atau garis batasnya di peta, atau lewat pemilih kawasan. Kartu menampilkan nama kawasan (dari reverse geocode), `poi_count`, `density_per_km2`, kategori dominan, dan hingga lima tempat unggulan. Tombol "Lihat 20 tempat di sini" mencari hingga 20 tempat dalam radius 1 km dari centroid klaster.

StatsStrip menampilkan jumlah tempat makan, sel hotspot, sel sepi, jumlah klaster, luas gabungan klaster, dan waktu analisis dalam WIB.

### 4.8 StarRating

- Interaktif (form): 5 bintang dengan pilihan radio dan dukungan keyboard `←/→` untuk mengubah. Label pilihan, misalnya `aria-label="Beri 4 dari 5 bintang"`.
- Read-only: bintang penuh + angka `4,6` (koma) + `(18)`.

### 4.9 ReviewForm

- Textarea 96 px, counter `0/500`, tombol "Kirim ulasan" (disabled sampai rating dipilih).
- Setelah sukses, form menampilkan status "Ulasan tersimpan". Ringkasan rating dan daftar di halaman ikut diperbarui. Kiriman baru dari halaman lanjutan membawa pengguna kembali ke halaman pertama daftar.
- Jika sudah pernah mengulas: form terisi dan tombol berubah "Perbarui ulasan".

### Daftar ulasan dan ringkasan rating

Tamu dan pengguna yang masuk dapat melihat rata-rata, jumlah ulasan, dan distribusi jumlah untuk setiap bintang. Daftar menampilkan nama penulis, rating, tanggal relatif, dan teks jika ada. Urutkan dari ulasan terbaru dengan 10 entri per halaman. Paginasi memakai parameter `review_page` dan mempertahankan koordinat yang sudah ada di URL detail. Jika sebuah halaman sudah kosong, sediakan tautan ke halaman terakhir yang tersedia.

### 4.10 State

| State | Tampilan |
|---|---|
| Loading daftar | 3 skeleton kartu (shimmer 1,2 s) |
| Loading peta | placeholder abu + spinner tengah |
| Empty (radius) | ikon peta + "Belum ada tempat makan dalam radius 500 m" + tombol "Perluas ke 1 km" |
| Error API | "Gagal memuat data" + tombol "Coba lagi" + kode request |
| Offline | banner "Kamu sedang offline" |
| Izin lokasi ditolak | kartu bantuan 3 langkah + "Pilih titik di peta" |
| Data analisis belum ada | "Analisis hotspot belum dijalankan" + tautan ke `/tentang` |

### 4.11 UserMenu

Header menampilkan tombol **Masuk** bagi tamu. Pengguna dengan sesi aktif melihat ikon akun, dengan nama tampilan di layar lebar. Buka ikon untuk membaca nama dan memilih **Keluar**. Tombol keluar dinonaktifkan saat diproses, dan kegagalan ditampilkan di dalam panel. Keluar menutup sesi pada browser saat ini dan membuka kembali peta dalam mode tamu.

Tamu yang membuka favorit atau profil diarahkan ke **Masuk**. Setelah masuk lewat kata sandi atau tautan email, halaman kembali ke tujuan lokal di `next`. Aksi ulasan dari halaman detail menyimpan posisi ulasan, dan daftar favorit menyimpan offset. Tujuan kosong atau tidak valid kembali ke peta.

### 4.12 Profil

Tautan **Profil saya** di menu akun membuka `/profil`. Halaman menampilkan jumlah ulasan dan favorit serta satu kolom nama tampilan. Saat menyimpan, kontrol dinonaktifkan dan pesan hasil tampil di bawah kolom. Setelah berhasil, nama di header mengikuti nama yang tersimpan.

### 4.13 Daftar favorit

Tautan **Favorit saya** di menu akun membuka daftar pribadi, dari simpanan terbaru. Setiap tempat dapat dibuka atau langsung dihapus dari daftar. Item muncul kembali jika penghapusan gagal. Jika daftar kosong, tampilkan tautan **Jelajahi tempat makan**. Daftar panjang memakai paginasi 20 tempat.

---

## 5. Peta

| Aspek | Nilai |
|---|---|
| Library | Leaflet 1.9 + react-leaflet 5 (dynamic import, `ssr:false`) |
| Tile default | CARTO Positron (`light_all`), attribution wajib |
| Tile alternatif | OSM standard (fallback bila CARTO gagal) |
| Pusat awal | `-7.7956, 110.3695` |
| Zoom awal | 13 (kota), 15 setelah lokasi diketahui |
| Zoom kontrol | 3–19 |
| Marker POI | Pin 28×36 px, warna per kategori; aktif = 36×46 + ring |
| Marker posisi | Lingkaran biru 16 px + halo akurasi (`accuracy` meter) |
| Grid | `Polygon` GeoJSON, `fillOpacity .55`, garis `#0F172A` 0.5 px, `weight 0` saat zoom < 14 |
| Klaster | `Polygon` `dashArray "6 4"`, garis `#800026` 2 px |
| Interaksi | klik sel → tooltip; klik klaster → ClusterPanel |
| Performa | `preferCanvas: true` untuk layer grid; marker di-*cluster* bila > 300 |

Aktifkan grid dari tombol **Kepadatan** pada peta terdekat. Grid digambar di pane Canvas di bawah marker. Tooltip muncul saat hover atau tap dan menampilkan jumlah POI, kategori dominan, dan status sel. Tap pada sel aktif membuka tooltip. Untuk memilih pusat pencarian pada area grid, matikan layer **Kepadatan** terlebih dahulu.

Tombol **Hotspot** menampilkan batas putus-putus dan nama kawasan. Batas berada di atas grid, dan marker tempat makan tetap di urutan teratas. Label kawasan tampil mulai zoom 13. Area dalam batas klaster tetap dapat dipakai untuk membuka tooltip sel grid.

Jika persentil sama, batas bawah (`≤ P10`, lalu `≤ P25`) berlaku lebih dulu. Sel setelah dua batas itu diberi warna hotspot saat `≥ P90`, warna normal saat `≤ P75`, dan warna padat untuk sisanya. Status pada tooltip tetap memakai `properties.class` dari API.

> Attribution wajib tampil: `© OpenStreetMap contributors © CARTO`. Tidak boleh ditutupi bottom sheet.

---

## 6. Konten & Copywriting

| Konteks | Teks |
|---|---|
| Tombol utama | "Gunakan lokasi saya" |
| Saat meminta izin | "Kami butuh lokasi kamu untuk menampilkan tempat makan terdekat." |
| Izin ditolak | "Lokasi tidak aktif. Aktifkan izin lokasi di browser, atau pilih titik di peta." |
| Empty nearby | "Belum ada tempat makan dalam radius {r}. Coba perluas radius." |
| Tanpa rating | "Belum ada ulasan" |
| Jam tak diketahui | "Jam buka tidak tersedia" |
| Analisis usang | "Data kepadatan diperbarui {tanggal}" |
| Login gate favorit | "Masuk untuk menyimpan favorit." |
| Sukses favorit | "Disimpan ke favorit" |
| Hapus favorit | "Dihapus dari favorit" |
| Error umum | "Ada yang salah. Coba lagi sebentar lagi." |

**Aturan penulisan:** sapaan "kamu", kalimat ≤ 12 kata untuk aksi, angka memakai format Indonesia (`1.000`, `4,6`).

---

## 7. Aksesibilitas (WCAG 2.2 AA)

| Kriteria | Implementasi |
|---|---|
| Kontras | Teks ≥ 4,5:1; komponen UI ≥ 3:1 |
| Fokus | Ring 2 px `primary-500` + offset 2 px, tidak dihapus |
| Keyboard | Semua kontrol dapat dicapai Tab; peta punya fallback daftar |
| Peta non-visual | Tombol "Tampilkan sebagai daftar" di atas peta; daftar = konten setara |
| Status dinamis | `aria-live="polite"` untuk hasil geolokasi & jumlah hasil filter |
| Form | `label` eksplisit, error terhubung `aria-describedby` |
| Target sentuh | ≥ 44×44 px |
| Gerak | Hormati `prefers-reduced-motion` (matikan transisi sheet) |
| Zoom | Layout tetap utuh hingga 200% |
| Bahasa | `lang="id"` pada `<html>` |

---

## 8. Motion

| Elemen | Durasi | Easing |
|---|---|---|
| Hover kartu | 120 ms | ease-out |
| Bottom sheet snap | 220 ms | `cubic-bezier(.32,.72,0,1)` |
| Marker select | 160 ms | ease-out (scale 1 → 1.25) |
| Panel detail masuk | 200 ms | ease-out (translateY 8 px → 0) |
| Toast | 180 ms masuk / 150 ms keluar | ease-out |

---

## 9. Ikonografi

- Set: **Lucide** (konsisten dengan gaya garis 1.5 px).
- Ukuran: 16 (inline), 20 (tombol), 24 (header).
- Warna mengikuti `currentColor`.
- Ikon kategori: `utensils` (restoran), `coffee` (kafe), `sandwich`/`burger` (cepat saji), `rice-bowl` → fallback `bowl` (warung), `cake` (toko kue), `store` (food court), `ellipsis` (lainnya).

---

## 10. Checklist Desain Sebelum Rilis

- [ ] Semua state (loading, empty, error, offline) punya desain.
- [ ] Kontras teks & badge lolos AA (cek dengan axe DevTools).
- [ ] Layout 360 px, 768 px, 1280 px, 1920 px tidak pecah.
- [ ] Peta tetap bisa dipakai tanpa mouse (keyboard + fallback daftar).
- [ ] Attribution peta & sumber data terlihat.
- [ ] Angka jarak/rating memakai format Indonesia.
- [ ] Token warna/tipografi dipakai lewat `@theme`, tidak ada hex lepas di komponen.
- [ ] `prefers-reduced-motion` dihormati.
