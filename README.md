# KulinerDekat

> Temukan yang dekat, pahami yang ramai.

Aplikasi web yang menggabungkan **Location-Based Service** (tempat makan terdekat dari posisi pengguna) dengan **Geospatial Intelligence** (peta hotspot kuliner dan kawasan sepi) untuk wilayah Yogyakarta.

Dibangun sebagai proyek mata kuliah GPS semester 5.

---

**Demo publik** · [KulinerDekat](https://kulinerdekat.vercel.app/)

## Status

| Milestone | Status |
|---|---|
| M0 — Fondasi (Next.js, Postgres/PostGIS, tooling) | ✅ selesai |
| M1 — Data (Overture + OSM) | Baseline rilis awal mencakup 9.640 POI aktif. Jam buka tersedia untuk 317 tempat (3,3%). |
| M2 — LBS (peta & tempat terdekat) | ✅ peta, lokasi, daftar, filter radius/kategori, pencarian, detail tempat |
| M3 — Geospatial (grid + DBSCAN) | Grid kepadatan, klaster, hotspot, dan statistik tersedia. Jadwal analisis produksi sudah aktif. |
| M4 — Akun (auth, favorit, ulasan) | Login, profil, favorit, ulasan, dan agregasi rating tersedia. |
| M5 — Polish & rilis | Rilis publik, audit, dan pemeriksaan kesehatan produksi selesai. |

Papan progres harian: [`TODO.md`](./TODO.md).

---

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Leaflet · Supabase Postgres + PostGIS · DuckDB (ingesti) · Vitest.

Detail & alasan pemilihan: [`TECH_STACK.md`](./TECH_STACK.md).

---

## Prasyarat

- Node.js 20+ (disarankan 22/24)
- pnpm 12 (`corepack enable` lalu `corepack prepare pnpm@12.15.0 --activate`)
- Akun/proyek Supabase (PostGIS aktif) **atau** Supabase CLI + Docker untuk lokal
- Python 3.12+ + `duckdb` (hanya untuk skrip ingesti data; diuji di 3.14)

---

## Setup

```bash
# 1. Install dependency
pnpm install
pnpm exec playwright install chromium  # sekali, untuk pnpm test:e2e

# 2. Konfigurasi environment
cp .env.example .env.local
# isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dll.
pip install -r scripts/requirements.txt   # dependency skrip data (sekali)

# 3. Terapkan skema database
supabase link --project-ref <ref>   # atau `supabase start` untuk lokal
supabase db push
supabase db reset                    # opsional: terapkan seed 10 POI dev

# 4. Jalankan
pnpm dev                             # http://localhost:3000
```

> Env divalidasi dengan Zod di `lib/config.ts`. Jika ada kunci yang hilang, aplikasi gagal cepat dengan pesan jelas.

---

## Perintah

| Perintah | Fungsi |
|---|---|
| `pnpm dev` | Dev server (Turbopack) |
| `pnpm build` | Production build |
| `pnpm start` | Jalankan hasil build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Vitest (unit) |
| `pnpm test:py` | pytest (unit skrip Python) |
| `pnpm test:e2e` | Playwright (smoke peta, lokasi, filter) |
| `pnpm data:overture` | Ingest Overture → `places` (idempoten) |
| `pnpm data:osm` | Ingest OSM Overpass + dedupe 30 m |
| `pnpm data:hours` | Normalisasi `opening_hours` → `hours` jsonb |
| `pnpm analyze` | Grid + DBSCAN → `analysis_runs` (M3) |

---

Untuk menjalankan skenario Playwright yang membutuhkan sesi, isi `E2E_ACCOUNT_EMAIL` dan `E2E_ACCOUNT_PASSWORD` dengan kredensial akun uji yang sudah aktif sebagai environment variables. Skenario pengunjung tetap berjalan tanpa kredensial.

## Struktur

```
app/          halaman (RSC) + route handler /api/v1/* (M2+)
components/   UI: map/, places/, hotspot/, reviews/, auth/, ui/ (M2+)
lib/          config, Supabase client, formatter, envelope HTTP
supabase/     migrations/ + seed.sql
scripts/      ingesti & analisis (M1/M3)
tests/        unit (Vitest) & e2e (M2+)
types/        tipe database
```

Arsitektur lengkap: [`ARCHITECTURE.md`](./ARCHITECTURE.md).

---

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [`PRD.md`](./PRD.md) | Fitur, acceptance criteria, milestone |
| [`TECH_STACK.md`](./TECH_STACK.md) | Teknologi & justifikasi |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Diagram & alur data |
| [`DATABASE.md`](./DATABASE.md) | Skema, RLS, fungsi spasial |
| [`API.md`](./API.md) | Kontrak endpoint |
| [`DESIGN.md`](./DESIGN.md) | Token, layout, komponen, a11y |
| [`AGENTS.md`](./AGENTS.md) | Aturan kerja agent/kontributor |
| [`TODO.md`](./TODO.md) | Backlog & status |

---

## Demo untuk penilaian

1. Buka [KulinerDekat](https://kulinerdekat.vercel.app/), klik **Kedai kopi**, lalu daftar dengan email dan kata sandi. Versi publik langsung membuka hasil Kafe.
2. Buka **Terdekat** dan izinkan lokasi. Jika izin ditolak, tampilkan peta dan pilih titik di Jogja secara manual.
3. Buka detail tempat, lihat jarak dan jadwal bila tersedia, lalu simpan tempat dan cek halaman **Tersimpan**.
4. Buka **Eksplorasi**. Pilih lingkaran dan bandingkan kawasan. Warna pekat menunjukkan konsentrasi tempat makan yang lebih tinggi.
5. Untuk lampiran laporan, jalankan `pnpm data:export-hotspots https://kulinerdekat.vercel.app kawasan-jogja.csv`. CSV mencantumkan UUID dan waktu analisis agar hasil bisa dirujuk kembali.

Skrip audit otomatis memakai axe untuk alur yang dicakup Playwright. Pengukuran beranda produksi mencatat skor Lighthouse mobile 98 dan desktop 100, dengan skor aksesibilitas 100 pada keduanya. LCP mobile 1,40 detik dan P95 endpoint Terdekat 99 ms dari 20 sampel. Pengujian reproduksi di GitHub Actions menyimpan satu snapshot Overpass dan mengulang reset, impor, dan analisis pada Supabase lokal runner.

Jalankan `pnpm demo:check` untuk mengecek beranda dan data sebelum presentasi. Gunakan `pnpm demo:check http://127.0.0.1:3000` untuk preview lokal. Gunakan [endpoint kesehatan](https://kulinerdekat.vercel.app/api/v1/health) untuk mengecek kesiapan data sebelum demo.

## Konfigurasi email akun

- Setel `NEXT_PUBLIC_SITE_URL` ke origin aplikasi. Gunakan origin yang sama di browser saat menguji PKCE secara lokal, misalnya `http://127.0.0.1:3000`.
- Versi publik langsung membuka sesi setelah daftar. Jika konfirmasi email diaktifkan kembali atau tautan masuk lewat email digunakan, setel **Site URL** ke URL aplikasi, dan daftarkan callback pada **Redirect URLs**. Contoh untuk lokal `http://127.0.0.1:3000/auth/callback?next=**`. Untuk produksi, gunakan pola yang sama dengan origin HTTPS produksi. Gunakan SMTP produksi jika email akan dikirim ke pengguna di luar tim Supabase.
- Template bawaan mengembalikan `code` PKCE dan membutuhkan browser yang memulai permintaan. Agar email bisa dibuka dari browser lain, gunakan tautan `{{ .RedirectTo }}&amp;token_hash={{ .TokenHash }}&amp;type=email` di template **Confirm signup**, dan ganti `type=email` menjadi `type=magiclink` di template **Magic Link**. Aplikasi selalu mengirim URL callback dengan parameter `next`.

## Data & Atribusi

Data POI berasal dari [Overture Maps Foundation](https://docs.overturemaps.org/attribution/#places), dengan lisensi sesuai penyedia data, dan [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), dengan lisensi ODbL. Peta dasar default memakai tile OpenStreetMap Standard dengan atribusi di peta. Metode analisis dan wilayah studi dijelaskan di [DATABASE.md §5.4](./DATABASE.md#54-run_analysis--grid--dbscan).

Rating dan ulasan berasal dari pengguna aplikasi ini — bukan salinan dari layanan pihak ketiga.

---

## Lisensi

Belum ditentukan (proyek akademik).
