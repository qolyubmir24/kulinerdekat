# PRD — KulinerDekat

> **Versi:** 1.0.0
> **Status:** Draft untuk MVP
> **Tanggal:** 1 Desember 2026
> **Pemilik produk:** Mahasiswa Semester 5 — Mata Kuliah GPS
> **Dokumen terkait:** [TECH_STACK.md](./TECH_STACK.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [DATABASE.md](./DATABASE.md) · [API.md](./API.md) · [DESIGN.md](./DESIGN.md) · [AGENTS.md](./AGENTS.md)

---

## 1. Ringkasan Eksekutif

**KulinerDekat** adalah aplikasi web yang memanfaatkan data lokasi tempat makan (restoran, kafe, tempat makan cepat saji, warung, dan sejenisnya) untuk dua tujuan sekaligus:

1. **Location-Based Service (LBS)** — menunjukkan tempat makan yang **paling dekat** dengan posisi pengguna saat ini, lengkap dengan jarak, kategori, status buka, dan rating.
2. **Geospatial Intelligence** — mengolah sebaran titik kuliner menjadi informasi pola: **kawasan hotspot** (konsentrasi tempat makan tinggi) dan **kawasan sepi** (konsentrasi rendah) di wilayah studi.

Keduanya disatukan dalam satu peta interaktif: pengguna bisa melihat "di mana saya" dan "di mana kuliner berkumpul" dalam satu tampilan.

---

## 2. Latar Belakang & Masalah

### 2.1 Konteks

Wilayah studi: **Kota Yogyakarta dan sekitarnya** (bbox `-7.90,110.30` s.d. `-7.65,110.50`), dengan pusat peta di `-7.7956, 110.3695`.

Yogyakarta adalah kota pelajar dengan kepadatan usaha kuliner yang sangat tinggi dan tidak merata. Sebagian kawasan (mis. sekitar kampus, Malioboro, kawasan wisata) memiliki puluhan tempat makan dalam radius beberapa ratus meter, sementara kawasan lain relatif kosong.

### 2.2 Masalah Pengguna

| # | Masalah | Dampak |
|---|---|---|
| M1 | Pengguna harus membuka beberapa aplikasi untuk mencari tempat makan terdekat | Waktu terbuang, pengalaman terfragmentasi |
| M2 | Pencarian berbasis teks tidak mempertimbangkan jarak nyata | Hasil relevan secara nama, tapi jauh secara lokasi |
| M3 | Sulit mengetahui kawasan mana yang padat kuliner (untuk memilih area makan/jalan-jalan) | Keputusan kurang informasi |
| M4 | Pelaku usaha / peneliti tidak punya gambaran persebaran kuliner per kawasan | Sulit analisis lokasi usaha |

### 2.3 Peluang

Data POI (Point of Interest) terbuka seperti **Overture Maps Places** dan **OpenStreetMap** menyediakan ribuan titik kuliner berkoordinat untuk Yogyakarta secara gratis. Dengan PostGIS, data tersebut dapat diolah menjadi layanan jarak dan analisis kepadatan tanpa biaya API berbayar.

---

## 3. Tujuan & Non-Tujuan

### 3.1 Tujuan (Goals)

| ID | Tujuan | Indikator |
|---|---|---|
| G1 | Menampilkan tempat makan terdekat dari posisi pengguna | Daftar 20 terdekat tampil < 3 detik |
| G2 | Memvisualkan hotspot & kawasan sepi kuliner | Layer peta dengan legenda & angka per kawasan |
| G3 | Memberi konteks per tempat makan | Detail POI: kategori, alamat, jam buka, rating, jarak |
| G4 | Menerapkan prinsip LBS + Geospatial Intelligence secara eksplisit di kode & dokumen | Setiap fitur dapat dipetakan ke salah satu bidang |

### 3.2 Non-Tujuan (Out of Scope MVP)

- Aplikasi mobile native (Android/iOS) — MVP berbasis web responsif.
- Pemesanan makanan, pembayaran, atau pengantaran.
- Navigasi turn-by-turn (routing).
- Sistem rekomendasi berbasis machine learning personalisasi.
- Multi-kota / multi-negara (hanya bbox Yogyakarta pada MVP).
- Integrasi harga menu real-time.
- Panel admin CRUD lengkap (hanya skrip ingestion; lihat §6.9).

---

## 4. Persona

| Persona | Deskripsi | Kebutuhan utama |
|---|---|---|
| **Rani — Mahasiswa** | Tinggal di sekitar kampus, sering cari makan murah cepat | "Yang paling dekat & buka sekarang" |
| **Bagas — Wisatawan lokal** | Jalan-jalan akhir pekan, ingin tahu area kuliner ramai | "Kawasan mana yang banyak tempat makan?" |
| **Bu Sri — Pelaku usaha** | Punya warung, ingin tahu kepadatan pesaing di sekitar | "Seberapa padat kuliner di radius 1 km?" |
| **Dosen / Penilai** | Mengevaluasi penerapan konsep LBS & analisis spasial | "Apakah metode & datanya jelas dan dapat direproduksi?" |

---

## 5. Definisi Istilah

| Istilah | Definisi operasional di KulinerDekat |
|---|---|
| **POI** | Satu titik tempat makan dengan koordinat, nama, dan kategori |
| **Radius terdekat** | Jarak pencarian dari posisi pengguna; default **1.000 m**, rentang 250 m – 5.000 m |
| **Grid cell** | Sel persegi **500 m × 500 m** pada CRS EPSG:32749 (UTM 49S) |
| **Hotspot** | Sel grid dengan jumlah POI ≥ **persentil 90** dari sebaran sel dan minimal **3 POI**, **atau** klaster DBSCAN dengan ≥ **20 POI** |
| **Kawasan sepi** | Sel grid dengan jumlah POI ≤ **persentil 25** dari sebaran sel |
| **Klaster** | Hasil `ST_ClusterDBSCAN` dengan `eps = 300 m`, `minpoints = 8` |
| **Status buka** | Hasil evaluasi jadwal `hours` (jsonb) terhadap waktu sekarang di zona `Asia/Jakarta` |
| **Rating** | Rata-rata rating 1–5 dari ulasan pengguna terdaftar di aplikasi |

---

## 6. Lingkup MVP — Fitur & Acceptance Criteria

Prioritas memakai MoSCoW: **M**ust / **S**hould / **C**ould.

### F1 — Peta & Pendeteksian Lokasi `M`

**User story:** Sebagai pengguna, saya ingin aplikasi mengetahui posisi saya agar bisa menampilkan tempat makan di sekitar.

**Acceptance criteria**
- [ ] Peta Leaflet tampil dengan pusat default Yogyakarta (`-7.7956, 110.3695`, zoom 13) sebelum lokasi diketahui.
- [ ] Tombol **"Lokasi saya"** meminta izin geolokasi browser.
- [ ] Jika izin diberikan: peta bergeser ke posisi pengguna, marker lokasi tampil, dan daftar terdekat dimuat.
- [ ] Jika izin ditolak / timeout > 10 detik: tampil pesan ramah + tombol coba lagi, dan pengguna tetap bisa menjelajah peta manual serta memilih titik pusat dengan klik peta.
- [ ] Posisi pengguna **tidak disimpan** ke database (hanya di memori & `sessionStorage`).
- [ ] Akurasi (`coords.accuracy`) ditampilkan bila > 100 m, mis. "Akurasi ±150 m".

**Metrik:** proses lokasi → daftar terisi ≤ 5 detik pada jaringan 4G.

---

### F2 — Daftar & Peta Tempat Terdekat `M`

**User story:** Sebagai pengguna, saya ingin melihat tempat makan terdekat diurutkan berdasarkan jarak.

**Acceptance criteria**
- [ ] Daftar menampilkan maksimal 20 POI, terurut jarak membesar, dengan jarak dalam meter/kilometer.
- [ ] Setiap item menampilkan: nama, chip kategori, jarak, rating (bila ada), badge "Buka"/"Tutup".
- [ ] Mengklik item menyorot marker terkait dan sebaliknya (dua arah).
- [ ] Radius otomatis dimulai dari 1.000 m dan diperluas bila hasil belum mencapai lima tempat, hingga batas 5.000 m. Area kembali ke ukuran awal ketika lokasi atau filter berubah.
- [ ] Hasil kosong menawarkan pilihan mengganti filter atau memilih area lain pada peta. Kegagalan jaringan menawarkan coba lagi.
- [ ] Landing page di `/` mengarahkan pengunjung untuk masuk sebelum membuka `/terdekat`. Pada ponsel, daftar tampil lebih dulu dan peta tersedia lewat tombol "Lihat peta".
- [ ] Server merespons dengan `meta.total` dan `meta.radius_m`.

---

### F3 — Filter Kategori & Status Buka `M`

**User story:** Sebagai pengguna, saya ingin menyaring hasil berdasarkan jenis tempat makan dan yang sedang buka.

**Acceptance criteria**
- [ ] Chip kategori: Semua, Restoran, Kafe, Cepat Saji, Warung, Toko Kue, Food Court.
- [ ] Filter kategori dapat dikombinasikan (multi-select) dan tersimpan di URL query.
- [ ] Toggle "Buka sekarang" hanya menampilkan POI yang buka pada waktu request.
- [ ] Filter berlaku untuk daftar **dan** marker peta secara konsisten.
- [ ] Badge jumlah hasil aktif tampil di header filter.

---

### F4 — Peta Hotspot & Kawasan Sepi `M`

**User story:** Sebagai pengguna, saya ingin melihat kawasan mana yang padat dan sepi tempat makan.

**Acceptance criteria**
- [ ] Toggle layer: **Marker**, **Grid Kepadatan**, **Hotspot** (bisa aktif bersamaan dengan urutan render yang jelas).
- [ ] Grid dirender sebagai poligon berwarna mengikuti skala `YlOrRd` berdasarkan `poi_count`.
- [ ] Klaster hotspot dirender sebagai poligon bergaris tegas + label nama kawasan.
- [ ] Legenda menampilkan 5 kelas warna + angka ambang tiap kelas.
- [ ] Hover/klik sel menampilkan tooltip: jumlah POI, kategori dominan, status (hotspot/netral/sepi).
- [ ] Statistik ringkas tampil: total POI, jumlah sel hotspot, jumlah sel sepi, cakupan area (km²).
- [ ] Data analisis memakai hasil run terakhir (`analysis_runs.status = 'success'`) dan menampilkan `computed_at`.

---

### F5 — Detail Tempat Makan `M`

**User story:** Sebagai pengguna, saya ingin melihat informasi lengkap satu tempat makan.

**Acceptance criteria**
- [ ] Halaman `/place/[id]` menampilkan: nama, kategori, alamat, jarak dari posisi (bila tersedia), status buka + jadwal per hari, rating agregat + jumlah ulasan, telepon/website (bila ada), mini-map.
- [ ] Tombol **"Rute"** membuka Google Maps directions di tab baru (`https://www.google.com/maps/dir/?api=1&destination=lat,lng`).
- [ ] Tombol **favorit** tersedia (butuh login; jika belum login → arahkan ke `/masuk?next=...`).
- [ ] POI yang tidak ditemukan → halaman 404 dengan tautan kembali ke peta.

---

### F6 — Autentikasi Pengguna `M`

**Acceptance criteria**
- [ ] Registrasi & login via email + password (Supabase Auth), plus opsi *magic link*.
- [ ] Sesi persist antar-refresh; logout menghapus sesi.
- [ ] Navigasi Terdekat, Eksplorasi, dan Tersimpan hanya tampil setelah masuk. Halaman `/terdekat`, `/hotspot`, dan `/favorit` mengarahkan pengunjung ke `/masuk` bila belum punya sesi.
- [ ] Seusai masuk, pengguna kembali ke tujuan lokal dari parameter `next`, termasuk posisi daftar atau bagian ulasan. Jika tujuan tidak valid, aplikasi membuka beranda.
- [ ] Nama tampilan default = bagian lokal email; dapat diubah di halaman profil.
- [ ] Validasi: email format valid, password minimal 8 karakter.
- [ ] Pesan error tidak membocorkan apakah email terdaftar.

---

### F7 — Favorit `S`

**Acceptance criteria**
- [ ] Toggle simpan/hapus favorit dari kartu & halaman detail, optimistic UI.
- [ ] Halaman `/favorit` menampilkan daftar favorit terurut waktu disimpan.
- [ ] Satu POI hanya bisa difavoritkan sekali per user (unique constraint).
- [ ] Menghapus favorit langsung menghilangkan item dari daftar.

---

### F8 — Ulasan & Rating `S`

**Acceptance criteria**
- [ ] Pengguna login dapat memberi rating 1–5 + teks ulasan (maks. 500 karakter).
- [ ] Satu ulasan per user per POI; mengirim ulang berarti **update** ulasan.
- [ ] `places.rating_avg` dan `places.rating_count` ter-update otomatis via trigger.
- [ ] Ulasan baru tampil paling atas; menampilkan nama tampilan, rating, tanggal relatif.
- [ ] Pengguna hanya bisa mengubah/menghapus ulasannya sendiri (ditegakkan RLS).
- [ ] Rating wajib berupa bilangan 1–5. Rating tanpa teks diperbolehkan, dan teks lebih dari 500 karakter ditolak.

---

### F9 — Ringkasan Statistik `C`

- [ ] `/api/v1/stats/summary` mengembalikan total POI, jumlah hotspot, jumlah sel sepi, luas area tercakup, `computed_at`.
- [ ] Ditampilkan sebagai strip kecil di halaman hotspot.

### F10 — Reproducibility Data `M` *(non-UI)*

- [ ] Tersedia skrip ingestion Overture + OSM yang dapat dijalankan ulang dan menghasilkan dataset identik untuk bbox yang sama (dengan filter `confidence ≥ 0.5`).
- [ ] Tersedia skrip analisis yang menyimpan hasil ke `grid_cells`, `hotspot_clusters`, dan `analysis_runs`.

---

## 7. Alur Pengguna Utama

```
Buka aplikasi
   │
   ├─ izin lokasi? ──ya──► peta ke posisi ──► daftar 20 terdekat
   │                                   │
   │                                   ├─ geser radius ──► hasil berubah
   │                                   ├─ pilih kategori ──► hasil terfilter
   │                                   └─ klik kartu ──► detail POI
   │
   └─ tidak ──► peta Yogyakarta ──► klik peta untuk set titik pusat
                                     │
                                     └─ toggle "Hotspot" ──► lihat kawasan padat/sepi
```

---

## 8. Kebutuhan Non-Fungsional

| Aspek | Target |
|---|---|
| Performa | LCP < 2,5 s (4G); query nearby P95 < 400 ms; payload nearby < 80 KB |
| Skala data rilis awal | 9.640 POI aktif dalam wilayah studi Yogyakarta |
| Ketersediaan | 99% (best effort, free tier) |
| Responsif | 360 px – 1920 px, mobile-first |
| Aksesibilitas | WCAG 2.2 level AA untuk alur inti |
| Keamanan | RLS aktif di semua tabel; service-role key hanya di server; rate limit API |
| Privasi | Koordinat pengguna tidak dipersist; tidak ada tracking pihak ketiga |
| Lokalisasi | Bahasa Indonesia, format jarak metrik, zona waktu `Asia/Jakarta` |
| Kompatibilitas | Chrome/Edge/Firefox/Safari 2 versi terakhir |
| Observabilitas | Log terstruktur + error boundary + endpoint health |

---

## 9. Metrik Keberhasilan

| Metrik | Target MVP |
|---|---|
| Waktu muat daftar terdekat | ≤ 3 s (P95) |
| Persentase sesi yang memakai filter | ≥ 30% (uji coba terbatas) |
| Persentase POI dengan kategori valid | ≥ 95% |
| Cakupan jam buka rilis awal | 317 dari 9.640 POI (3,3%). Jam buka ditampilkan jika tersedia |
| Ulasan terkumpul saat demo | ≥ 20 |
| Analisis hotspot berhasil dijalankan ulang | 100% (idempoten) |

---

## 10. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Data Overture tidak lengkap untuk sebagian area | Hasil terdekat bolong | Gabung dengan OSM Overpass; tampilkan disclaimer cakupan data |
| `categories` Overture sangat granular | Kategori kacau | Tabel pemetaan kategori + aturan fallback `lainnya` |
| Jam buka format bebas (OSM `opening_hours`) | Status buka salah | Parser library `opening_hours`, fallback "Jam buka tidak tersedia" |
| Akurasi GPS di dalam gedung | Jarak menyesatkan | Tampilkan akurasi; sediakan pilih titik manual |
| Kuota tile peta gratis | Peta tidak muncul | Pakai tile CARTO/OSM dengan attribution; cache & batasi zoom |
| Biaya Supabase melewati free tier | Layanan berhenti | Query terindeks, precompute grid, batasi limit 20/halaman |
| DBSCAN sensitif parameter | Klaster tidak wajar | Parameter dikunci di konfigurasi + hasil disimpan per `analysis_run` agar bisa dibandingkan |

---

## 11. Milestone

| Milestone | Isi | Kriteria selesai |
|---|---|---|
| **M0 — Fondasi** | Repo, Next.js, Tailwind, Supabase project, skema DB | `pnpm dev` jalan, migrasi sukses |
| **M1 — Data** | Ingestion Overture + OSM, normalisasi kategori & jam | Baseline 9.640 POI aktif, ≥ 95% kategori valid, dan jam buka sesuai ketersediaan sumber |
| **M2 — LBS** | Peta, geolokasi, nearby, filter, detail | F1–F5 lulus AC |
| **M3 — Geospatial** | Grid, DBSCAN, hotspot/sepi, legenda, statistik | F4 + F10 lulus AC |
| **M4 — Akun** | Auth, favorit, ulasan, agregasi rating | F6–F8 lulus AC |
| **M5 — Polish** | A11y, performa, error state, dokumentasi, deploy | Lighthouse ≥ 90 (perf & a11y), demo siap |

---

## 12. Dokumentasi dan Pertanyaan Terbuka

Alamat lama `/tentang` mengarah ke beranda. Metodologi ada di [DATABASE.md §5.4](./DATABASE.md#54-run_analysis--grid--dbscan) dan sumber data di [README](./README.md#data--atribusi). Kredit penyedia tile aktif tampil langsung di peta.

1. Apakah demo akan dijalankan offline? Jika ya, perlu seed SQL mandiri tanpa Supabase.
2. Apakah diperlukan ekspor CSV hasil analisis hotspot untuk lampiran laporan?
