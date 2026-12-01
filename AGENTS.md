# AGENTS.md — Panduan Kerja untuk Agent & Kontributor

> **Proyek:** KulinerDekat — LBS + Geospatial Intelligence untuk tempat makan di Yogyakarta
> **Stack:** Next.js 15 · TypeScript · Tailwind 4 · Leaflet · Supabase Postgres/PostGIS
> **Versi dokumen:** 1.0.0 · **Terakhir diperbarui:** 1 Desember 2026

Dokumen ini adalah **kontrak kerja**. Baca dulu sebelum menyentuh kode. Jika instruksi pengguna bertentangan dengan dokumen ini, **tanyakan** — jangan langsung menyimpang.

---

## 1. Dokumen Acuan

| Dokumen | Isi | Kapan dibaca |
|---|---|---|
| [PRD.md](./PRD.md) | Fitur, acceptance criteria, persona, milestone | Sebelum menambah/mengubah fitur |
| [TECH_STACK.md](./TECH_STACK.md) | Teknologi, versi, alasan, env vars | Sebelum menambah dependency |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Diagram, alur data, struktur folder, keamanan | Sebelum membuat modul baru |
| [DATABASE.md](./DATABASE.md) | DDL, index, RLS, fungsi SQL, ingestion | Sebelum mengubah skema atau query spasial |
| [API.md](./API.md) | Kontrak endpoint, error, validasi | Sebelum menambah/mengubah route |
| [DESIGN.md](./DESIGN.md) | Token, layout, komponen, copy, a11y | Sebelum menulis UI |
| [TODO.md](./TODO.md) | Backlog harian, status, owner, PR | **Setiap memulai/menyelesaikan task** |

**Aturan konsistensi:** nama tabel di DATABASE.md = nama di API.md = nama folder/fungsi di ARCHITECTURE.md. Jika salah satu berubah, perbarui yang lain dalam perubahan yang sama.

**Sebelum mulai bekerja:** buka `TODO.md` §2 (Next Up), ambil satu task, isi kolom Owner, lalu perbarui status + link PR **sebelum** commit (prosedur lengkap di `TODO.md` §1).

---

## 2. Fakta Cepat

| Item | Nilai |
|---|---|
| Wilayah studi | bbox `110.30,-7.90,110.50,-7.65` |
| Pusat peta | `-7.7956, 110.3695`, zoom 13 |
| CRS analisis | EPSG:32749 (UTM 49S), meter |
| Grid | 500 m × 500 m |
| DBSCAN | `eps = 300 m`, `minpoints = 8` |
| Ambang hotspot | sel ≥ P90 (min. 3 POI) atau klaster ≥ 20 POI |
| Ambang sepi | sel ≤ P25 |
| Radius nearby default | 1.000 m (250–5.000) |
| Zona waktu | `Asia/Jakarta` |
| Bahasa UI & dokumen | Indonesia; istilah teknis Inggris |
| Sumber data | Overture Maps Places (utama) + OSM Overpass (pelengkap), **tanpa API key berbayar** |

---

## 3. Perintah

```bash
# Setup
pnpm install
cp .env.example .env.local        # isi kredensial Supabase

# Pengembangan
pnpm dev                          # http://localhost:3000
pnpm build                        # production build
pnpm start                        # jalankan hasil build
pnpm lint                         # ESLint
pnpm typecheck                    # tsc --noEmit
pnpm test                         # Vitest (unit)
pnpm test:py                      # pytest (unit skrip Python)
pnpm test:e2e                     # Playwright
pnpm format                       # Prettier

# Database
supabase start                    # Postgres lokal + Studio
supabase db push                  # terapkan migrasi
supabase db reset                 # reset + seed
supabase gen types typescript --local > types/database.ts

# Data & analisis
pnpm data:overture                # ingest Overture -> places
pnpm data:osm                     # ingest OSM Overpass
pnpm data:hours                   # normalisasi jam buka
pnpm analyze                      # grid + DBSCAN -> analysis_runs
```

**Sebelum menyatakan selesai, minimal jalankan:** `pnpm lint && pnpm typecheck && pnpm test && pnpm test:py`.

---

## 4. Struktur Folder (ringkas)

```
app/            halaman (RSC) + route handler /api/v1/*
components/     UI: map/, places/, hotspot/, reviews/, auth/, ui/
lib/            supabase clients, validation (Zod), geo utils, http helpers
scripts/        ingestion Python/TS + analyze.sql
supabase/       migrations/ dan seed.sql
types/          tipe DB hasil generate
tests/          unit (Vitest) dan e2e (Playwright)
```

Detail lengkap: [ARCHITECTURE.md §4](./ARCHITECTURE.md#4-struktur-folder).

---

## 5. Aturan Kode

### 5.1 Umum

- **TypeScript strict.** Tidak ada `any` tanpa alasan tertulis di komentar; gunakan `unknown` + validasi.
- **Server Component adalah default.** Tambahkan `"use client"` hanya untuk: peta (Leaflet), form, komponen dengan state/effect.
- **Tidak ada `useEffect` untuk fetching.** Gunakan RSC atau TanStack Query.
- **Import absolut** via alias `@/` (mis. `@/lib/supabase/server`).
- **Ukuran file:** komponen < 200 baris; jika lebih, pecah.
- **Komentar** menjelaskan *mengapa*, bukan *apa*. Bahasa Indonesia atau Inggris, konsisten per file.

### 5.2 Batas Data

| Boleh | Dilarang |
|---|---|
| Query PostGIS lewat RPC (`nearby_places`, `stats_summary`) | Menyusun SQL dengan interpolasi string |
| `createServerClient` untuk sesi pengguna | Mengirim `SUPABASE_SERVICE_ROLE_KEY` ke client |
| `service_role` hanya di route batch/ingest | `select *` tanpa `limit` pada tabel besar |
| Zod di setiap route handler | Mempercayai `req.json()` mentah |

### 5.3 Peta

- Leaflet **wajib** diimpor dinamis: `dynamic(() => import("@/components/map/MapShell"), { ssr: false })`.
- Jangan akses `window`/`document` di level modul.
- Selalu sertakan attribution tile.
- Layer grid memakai `preferCanvas: true` bila fitur > 200.

### 5.4 API

- Semua route handler mengembalikan envelope `{ data, meta }` atau `{ error, meta }` (lihat [API.md §1](./API.md#1-konvensi)).
- Setiap handler: `parse → validasi Zod → auth (bila perlu) → query → bentuk respons`.
- `meta.request_id` wajib ada; ambil dari header `x-request-id` atau generate.
- Status code mengikuti tabel di API.md §1.2.

### 5.5 Database

- Perubahan skema **hanya** lewat `supabase/migrations/*.sql` (jangan DDL manual di dashboard pada `main`).
- Setiap tabel baru: `enable row level security` + policy minimal.
- Setiap kolom geografis: gunakan `geography(Point,4326)` untuk jarak meter.
- Index wajib untuk kolom yang difilter/diurutkan pada query panas (lihat DATABASE.md §4.2).

### 5.6 UI

- Warna & spacing hanya dari token (`@theme` di `app/globals.css`); **tidak ada hex lepas** di komponen.
- Target sentuh ≥ 44×44 px; semua kontrol punya label aksesibel.
- Format angka Indonesia: `1.000`, `4,6`, `1,2 km`.
- Selalu sediakan state: loading (skeleton), empty, error, offline.

---

## 6. Konvensi Penamaan

| Jenis | Gaya | Contoh |
|---|---|---|
| File komponen | PascalCase | `PlaceCard.tsx` |
| File util/lib | kebab-case | `format-distance.ts` |
| Variabel/fungsi | camelCase | `fetchNearbyPlaces` |
| Tipe/Interface | PascalCase | `NearbyPlace` |
| Konstanta | SCREAMING_SNAKE | `DEFAULT_RADIUS_M` |
| Tabel/kolom DB | snake_case | `grid_cells.poi_count` |
| Route API | kebab-case, plural | `/api/v1/hotspots` |
| Query key | array | `["nearby", lat, lng, radius]` |
| Env var | SCREAMING_SNAKE | `ANALYSIS_SECRET` |

---

## 7. Environment Variables

| Nama | Client? | Wajib | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ya | ya | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ya | ya | anon key (aman untuk publik, dibatasi RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **tidak** | ya (server) | hanya untuk ingest/analisis |
| `DATABASE_URL` | **tidak** | ya (skrip) | koneksi Postgres langsung |
| `ANALYSIS_SECRET` | **tidak** | ya | proteksi `POST /analysis/run` |
| `NEXT_PUBLIC_MAP_TILE_URL` | ya | ya | template tile Leaflet |
| `NEXT_PUBLIC_MAP_ATTRIBUTION` | ya | ya | teks atribusi |
| `NOMINATIM_USER_AGENT` | **tidak** | ya | identitas klien Nominatim |

> File `.env.example` berisi semua kunci dengan nilai dummy. **Jangan pernah commit `.env.local`.**

---

## 8. Alur Kerja Fitur

1. **Baca** PRD (acceptance criteria) + API.md + DESIGN.md untuk fitur terkait.
2. **Periksa** apakah skema/endpoint sudah ada; jika belum, ubah dokumen dulu.
3. **Buat migrasi** (jika perlu) → `supabase db push` → generate ulang `types/database.ts`.
4. **Implementasi** lapisan: `lib` (logika) → route handler → komponen.
5. **Uji** unit untuk logika murni; e2e untuk alur utama.
6. **Perbarui dokumen** yang terdampak (API.md/DATABASE.md/DESIGN.md).
7. **Lint, typecheck, test** hijau.

---

## 9. Definition of Done

- [ ] Acceptance criteria di PRD terpenuhi.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:py` lulus.
- [ ] Tidak ada `console.log` sisa debugging.
- [ ] Semua state UI (loading/empty/error) ditangani.
- [ ] RLS & validasi input ada untuk data baru.
- [ ] Responsif 360 px dan 1280 px diperiksa.
- [ ] Dokumen terkait diperbarui (tabel/endpoint/token).
- [ ] Tidak ada secret di diff.

---

## 10. Larangan Keras

1. ❌ Commit `.env`, kunci Supabase, atau token apa pun.
2. ❌ Memakai `service_role` di kode client (`"use client"`).
3. ❌ Menonaktifkan RLS "sementara" di `main`.
4. ❌ Query `ST_Distance(...) < r` di `WHERE` (tidak memakai index) — gunakan `ST_DWithin`.
5. ❌ Memuat seluruh tabel `places` ke browser.
6. ❌ Menghapus POI fisik saat re-ingest — cukup `is_active = false`.
7. ❌ Menyimpan koordinat pengguna ke database.
8. ❌ Menambah dependency baru tanpa alasan yang ditulis di PR/commit.
9. ❌ Mengubah `eps`/`minpoints` diam-diam — parameter adalah bagian dari metodologi laporan.
10. ❌ Menyalin rating/ulasan dari Google Places (melanggar ToS).

---

## 11. Testing

| Level | Alat | Fokus |
|---|---|---|
| Unit | Vitest | formatter jarak, parser jam, mapper kategori, skema Zod |
| Integrasi | Vitest + Supabase lokal | RPC `nearby_places` (radius, filter, urutan), trigger rating |
| E2E | Playwright | geolokasi (mock), filter, buka detail, login, ulasan, toggle hotspot |

Contoh kasus wajib:

- `distance < 1000` diformat `"212 m"`, `distance ≥ 1000` → `"1,2 km"`.
- `nearby` dengan `open_only=true` menyertakan POI tanpa jam buka (unknown ≠ tutup).
- Ulasan kedua dari user yang sama meng-*update*, bukan menggandakan.
- `run_analysis` dua kali berturut-turut menghasilkan dua `run_id` berbeda dan data terpisah.

---

## 12. Git & Commit

- Branch: `feat/<ringkas>`, `fix/<ringkas>`, `docs/<ringkas>`.
- Commit Conventional Commits: `feat(nearby): tambah filter radius`, `fix(reviews): cegah rating ganda`.
- Satu commit = satu perubahan logis.
- PR wajib menyebut dokumen yang diperbarui bila ada perubahan kontrak.

---

## 13. Saat Ragu

- **Data tidak ada?** Tampilkan state kosong yang jelas — jangan mengarang data.
- **Perlu kolom baru?** Tulis migrasi + perbarui DATABASE.md.
- **Perlu endpoint baru?** Tulis kontrak di API.md dulu.
- **Bingung soal bentuk UI?** Ikuti DESIGN.md; jika belum ada, usulkan ke pengguna.
- **Menemukan inkonsistensi dokumen?** Perbaiki dan sebutkan di ringkasan akhir.
