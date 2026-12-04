# TECH_STACK — KulinerDekat

> **Versi:** 1.0.0
> **Dokumen terkait:** [PRD.md](./PRD.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [DATABASE.md](./DATABASE.md) · [API.md](./API.md) · [AGENTS.md](./AGENTS.md)

---

## 1. Prinsip Pemilihan Teknologi

1. **Gratis / free tier** — proyek kuliah tidak boleh bergantung pada API berbayar.
2. **Satu bahasa di frontend & backend** — TypeScript end-to-end.
3. **Spasial di database, bukan di aplikasi** — PostGIS menangani jarak, grid, dan klaster.
4. **Data terbuka** — Overture Maps + OpenStreetMap, tanpa API key.
5. **Bisa dijelaskan** — setiap komponen punya alasan yang bisa ditulis di laporan.

---

## 2. Ringkasan Stack

| Layer | Teknologi | Versi |
|---|---|---|
| Bahasa | TypeScript | 5.6+ |
| Framework | Next.js (App Router) | 15.x |
| UI runtime | React | 19.x |
| Styling | Tailwind CSS | 4.x |
| Komponen UI | Radix UI primitives + komponen lokal (gaya shadcn/ui) | latest |
| Ikon | `lucide-react` | 1.x |
| Peta | Leaflet + react-leaflet | 1.9.x / 5.x |
| Heatmap | `leaflet.heat` (opsional) | 0.2.x |
| State/data fetching | TanStack Query | 5.x |
| Form & validasi | React Hook Form + Zod | 7.x / 4.x |
| Database | Supabase Postgres + PostGIS | PG 15+ / PostGIS 3.4+ |
| Auth | Supabase Auth | `@supabase/supabase-js` 2.x, `@supabase/ssr` 0.x |
| Ingest data | Python 3.12+ + DuckDB + `requests` | 3.12+ (diuji 3.14) / 2.x |
| Analisis spasial | SQL di PostGIS (`ST_ClusterDBSCAN`) + Psycopg untuk CLI Python | Psycopg 3.3+ |
| Jam buka | `opening_hours` (npm) untuk parsing, fungsi SQL untuk evaluasi | 3.x |
| Testing unit | Vitest | 5.x |
| Testing E2E | Playwright | 1.x |
| Lint & format | ESLint (next/core-web-vitals) + Prettier | 9.x / 3.x |
| Package manager | pnpm | 10.x+ |
| Deploy web | Vercel (Hobby) | — |
| Deploy DB | Supabase (Free) | — |
| CI | GitHub Actions | — |

---

## 3. Justifikasi per Layer

### 3.1 Next.js 15 (App Router) + React 19

- SSR/RSC memungkinkan halaman detail POI ter-render server-side → SEO & LCP baik.
- Route Handlers (`app/api/**/route.ts`) cukup untuk backend tipis; tidak perlu server Express terpisah.
- Deploy satu klik ke Vercel, gratis untuk proyek non-komersial.

**Ditolak:** Vite SPA + Express (dua deployment, CORS manual), Laravel (bukan TS end-to-end, kurva belajar tambahan).

### 3.2 Tailwind CSS 4

- Utility-first mempercepat pembuatan layout peta + sidebar.
- Token desain didefinisikan di `@theme` (lihat DESIGN.md) sehingga konsisten.
- Build cepat (engine Oxide).

**Ditolak:** CSS Modules murni (lambat menulis), MUI (bundle besar, gaya sulit dikustomisasi ke tema kuliner).

### 3.3 Leaflet + react-leaflet

- Ringan (~42 KB gzip), API stabil, ekosistem plugin besar (`leaflet.heat`, `leaflet.markercluster`).
- Peta dasar default: OpenStreetMap Standard dengan atribusi dan sesuai [kebijakan penggunaan tile](https://operations.osmfoundation.org/policies/tiles/). Penyedia dapat diganti lewat environment variables.
- Tidak butuh token seperti Mapbox.

**Ditolak:** MapLibre GL (lebih berat, vector tile butuh sumber tile tambahan), Google Maps JS (butuh billing account).

> Catatan teknis: Leaflet mengakses `window` → komponen peta wajib `dynamic(() => import(...), { ssr: false })`.

### 3.4 Supabase Postgres + PostGIS

- PostGIS menyediakan `geography(Point,4326)` dengan `ST_DWithin` (meter) dan KNN `<->` — inti fitur "terdekat".
- `ST_ClusterDBSCAN` sudah built-in → tidak perlu implementasi DBSCAN sendiri.
- Psycopg memberi `pnpm analyze` koneksi Postgres langsung via `DATABASE_URL` untuk batch di luar batas waktu HTTP.
- Supabase memberikan Auth, RLS, dan dashboard SQL gratis dalam satu layanan.
- `@supabase/ssr` membagikan sesi browser dan server melalui cookie. Browser client perlu membaca cookie untuk refresh dan alur PKCE, sehingga cookie ini dapat diakses kode browser. Konfigurasi memakai `SameSite=Lax`, path `/`, dan `Secure` di produksi.
- Middleware Next.js 15 memanggil `getClaims()` saat cookie sesi tersedia. Cookie hasil refresh diteruskan ke request Server Component dan respons browser dengan `Cache-Control: private, no-store`. Aset, `/auth/callback`, dan route `/api` ditangani di luar middleware. Route Auth dan API yang memerlukan sesi memakai server client per request serta respons privat saat menulis cookie. Otorisasi tetap dilakukan dengan identitas terverifikasi dan RLS.

**Ditolak:** Firebase/Firestore (query geo terbatas, tidak ada SQL spasial), MySQL (tanpa PostGIS), SQLite+SpatiaLite (sulit deploy multi-user).

### 3.5 Overture Maps Places (sumber data utama)

- Dataset POI terbuka (CDLA-Permissive 2.0) berisi nama, kategori taksonomi, alamat, kontak, dan `confidence`.
- Distribute sebagai Parquet di S3 publik → dibaca langsung oleh DuckDB tanpa API key dan tanpa batas kuota API.
- Cakupan Indonesia & Yogyakarta jauh lebih rapi daripada ekstraksi OSM mentah.

### 3.6 OSM Overpass (sumber pelengkap)

- Gratis, tanpa key, cocok untuk menarik POI baru/terbaru di area kecil (`amenity=restaurant|cafe|fast_food`, `shop=bakery`).
- Dipakai untuk melengkapi POI yang tidak ada di Overture dan untuk data `opening_hours`.

### 3.7 Kenapa bukan Google Places

| Kebutuhan | Google Places | Overture + OSM |
|---|---|---|
| Biaya | Berbayar setelah kredit | Gratis |
| API key & billing | Wajib | Tidak |
| Rating & ulasan | Ada (tidak boleh disimpan > 30 hari) | Tidak ada → kami buat ulasan sendiri |
| Bulk download | Tidak diizinkan | Boleh (Parquet) |
| Kecocokan tugas | Sulit direproduksi penilai | Skrip dapat dijalankan ulang |

Konsekuensi yang diterima: **rating berasal dari ulasan pengguna aplikasi**, bukan dari Google (lihat PRD F8).

---

## 4. Struktur Data & Ukuran

| Item | Nilai |
|---|---|
| BBOX wilayah studi | `minLng=110.30, minLat=-7.90, maxLng=110.50, maxLat=-7.65` |
| Luas area | ± 614 km² |
| Estimasi POI kuliner | 10.000 – 25.000 |
| Grid 500 m | ± 2.400 sel |
| Filter kualitas | `confidence >= 0.5`, `names.primary IS NOT NULL` |

---

## 5. Tooling Pengembangan

| Kebutuhan | Alat |
|---|---|
| Node | 20 LTS atau 22 LTS |
| Python | 3.12+ (hanya untuk ingest & analisis; diuji 3.14) |
| DuckDB CLI | 2.x (via `python -m` / paket `duckdb`) |
| pytest | 8+ (unit test skrip Python) |
| Runner TS | `tsx` 4.x (menjalankan `scripts/*.ts` tanpa build) |
| Supabase CLI | 1.x (`supabase start`, `supabase db push`) |
| Docker Desktop | Untuk `supabase start` lokal (opsional) |
| Editor | VS Code + ESLint + Prettier + Tailwind IntelliSense |

---

## 6. Perintah Standar

```bash
pnpm install            # install dependency
pnpm dev                # dev server (http://localhost:3000)
pnpm build              # production build
pnpm start              # jalankan hasil build
pnpm lint               # ESLint
pnpm typecheck          # tsc --noEmit
pnpm test               # Vitest
pnpm test:py            # pytest (unit test skrip Python)
pnpm test:e2e           # Playwright

# setup skrip Python (sekali)
pip install -r scripts/requirements.txt

supabase start          # DB lokal + studio
supabase db push        # terapkan migrasi
supabase db reset       # reset + seed

pnpm data:overture      # Overture -> filter -> upsert places (idempoten)
pnpm data:osm           # ingest OSM Overpass (refresh area kecil)
pnpm data:hours         # normalisasi jam buka (opening_hours -> jsonb)
pnpm data:cluster-labels --dry-run # cek kandidat nama kawasan
pnpm analyze            # hitung grid + DBSCAN + hotspot
```

---

## 7. Environment Variables

| Nama | Lingkup | Contoh |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client+server | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client+server | `eyJhbGci...` |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | `eyJhbGci...` |
| `DATABASE_URL` | skrip ingest/analisis | `postgresql://...:5432/postgres` |
| `ANALYSIS_SECRET` | server only | string acak 32+ char |
| `NEXT_PUBLIC_MAP_TILE_URL` | client | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` |
| `NEXT_PUBLIC_MAP_ATTRIBUTION` | client | `© OpenStreetMap contributors` |
| `NOMINATIM_USER_AGENT` | server only | `KulinerDekat/1.0 (email@kampus.ac.id)` |
| `NOMINATIM_BASE_URL` | skrip label klaster | URL dasar penyedia Nominatim, default `https://nominatim.openstreetmap.org/` |

> Aturan: variabel tanpa prefix `NEXT_PUBLIC_` **tidak boleh** diimpor di komponen client.

---

## 8. Batasan & Trade-off

| Batasan | Konsekuensi yang diterima |
|---|---|
| Free tier Supabase (500 MB DB, 5 GB egress) | Data disimpan ramping (tanpa raw payload besar), grid diprakirakan |
| Tanpa rating eksternal | Ulasan kosong saat awal; halaman menampilkan "Belum ada ulasan" |
| Tile gratis | Zoom maksimum 19, tanpa gaya 3D |
| DBSCAN dihitung batch | Hotspot tidak real-time — diperbarui manual/terjadwal |
| Data terbuka tidak seragam | Ada POI tanpa jam buka/telepon; UI harus toleran nilai null |

---

## 9. Rencana Pengembangan Bertahap

1. **Minggu 1** — setup repo, Tailwind, Supabase, skema awal.
2. **Minggu 2** — ingestion Overture → normalisasi → verifikasi kualitas.
3. **Minggu 3** — API nearby + peta + daftar terdekat.
4. **Minggu 4** — analisis grid/DBSCAN + layer hotspot.
5. **Minggu 5** — auth, favorit, ulasan, agregasi rating.
6. **Minggu 6** — a11y, performa, deploy, dokumentasi & demo.
