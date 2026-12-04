# ARCHITECTURE — KulinerDekat

> **Versi:** 1.0.0
> **Gaya arsitektur:** Monolit modular Next.js + Postgres/PostGIS (serverless)
> **Dokumen terkait:** [PRD.md](./PRD.md) · [TECH_STACK.md](./TECH_STACK.md) · [DATABASE.md](./DATABASE.md) · [API.md](./API.md)

---

## 1. Prinsip Arsitektur

1. **Spasial di database.** Semua perhitungan jarak, grid, dan klaster dieksekusi PostGIS. Aplikasi tidak memuat 25.000 POI ke memori.
2. **Satu deployment.** Next.js menangani UI dan API; tidak ada layanan backend terpisah.
3. **Batch untuk analisis, realtime untuk pencarian.** Hotspot dihitung periodik (`run_analysis`); pencarian terdekat dieksekusi per request.
4. **Batas kepercayaan tunggal.** Data master hanya ditulis dengan `service_role` (server), pengguna hanya menulis data miliknya lewat RLS.
5. **Reproducible.** Ingesti dan analisis berupa skrip SQL/Python yang dapat dijalankan ulang, dengan parameter terkunci.

---

## 2. Diagram Konteks (C4 Level 1)

```mermaid
flowchart LR
    U["Pengguna<br/>(browser)"]
    KD["KulinerDekat<br/>[Software System]"]
    OV["Overture Maps<br/>[Data Provider]"]
    OSM["OpenStreetMap / Overpass<br/>[Data Provider]"]
    NOM["Nominatim<br/>[Geocoding]"]
    TILE["Tile Server<br/>OpenStreetMap Standard"]
    SB["Supabase<br/>[Auth + Postgres/PostGIS]"]

    U -->|"HTTPS"| KD
    KD -->|"Parquet (batch)"| OV
    KD -->|"Overpass QL (batch)"| OSM
    KD -->|"reverse geocode"| NOM
    KD -->|"raster tile"| TILE
    KD -->|"SQL, Auth"| SB
```

---

## 3. Diagram Container (C4 Level 2)

```mermaid
flowchart TB
    subgraph Client["Browser"]
        RSC["React Server Components"]
        MAP["Leaflet Map<br/>(client-only)"]
        Q["TanStack Query cache"]
    end

    subgraph Vercel["Vercel — Next.js 15"]
        ROUTES["App Router<br/>pages & layouts"]
        HANDLERS["Route Handlers<br/>/api/v1/*"]
        LIB["Domain lib<br/>validation, geo, supabase"]
    end

    subgraph Supabase["Supabase"]
        AUTH["Auth (GoTrue)"]
        PG[("Postgres 15<br/>+ PostGIS")]
        FUNC["SQL Functions<br/>nearby_places, run_analysis"]
        RLS["Row Level Security"]
    end

    subgraph Jobs["GitHub Actions / lokal"]
        ING["scripts/ingest_overture.py"]
        OSMJ["scripts/ingest_osm.py"]
        ANA["scripts/analyze.sql"]
    end

    SRC["Overture S3<br/>+ Overpass API"]

    RSC --> ROUTES
    MAP --> Q
    Q --> HANDLERS
    ROUTES --> LIB
    LIB --> FUNC
    LIB --> PG
    ROUTES --> AUTH
    FUNC --> PG
    RLS --- PG

    ING --> SRC
    OSMJ --> SRC
    ING --> PG
    OSMJ --> PG
    ANA --> FUNC
```

---

## 4. Struktur Folder

```
kulinerdekat/
├─ app/
│  ├─ layout.tsx                     # shell, font, provider
│  ├─ page.tsx                       # landing publik dan pengalihan URL peta lama
│  ├─ terdekat/page.tsx              # peta + daftar terdekat (F1–F3)
│  ├─ globals.css                    # Tailwind @theme + base
│  ├─ hotspot/page.tsx               # dashboard hotspot (F4, F9)
│  ├─ place/[id]/page.tsx            # detail POI (F5)
│  ├─ favorit/page.tsx               # favorit (F7, protected)
│  ├─ profil/page.tsx                # ubah nama tampilan (F6, protected)
│  ├─ masuk/page.tsx                 # login (F6)
│  ├─ daftar/page.tsx                # registrasi (F6)
│  ├─ tentang/page.tsx               # pengalihan URL lama ke beranda
│  ├─ auth/callback/route.ts         # PKCE atau token hash email → sesi
│  └─ api/v1/
│     ├─ places/route.ts
│     ├─ places/nearby/route.ts
│     ├─ places/[id]/route.ts
│     ├─ places/[id]/reviews/route.ts
│     ├─ reviews/[id]/route.ts
│     ├─ categories/route.ts
│     ├─ grid/route.ts
│     ├─ hotspots/route.ts
│     ├─ hotspots/[clusterId]/route.ts
│     ├─ stats/summary/route.ts
│     ├─ favorites/route.ts
│     ├─ favorites/[placeId]/route.ts
│     ├─ profile/route.ts
│     ├─ geocode/reverse/route.ts
│     ├─ analysis/run/route.ts
│     └─ health/route.ts
├─ components/
│  ├─ map/{MapShell,LayerToggle,PlaceMarkers,ViewportPlaceMarkers,GridLayer,HotspotLayer,HotspotLegend,LocateButton}.tsx
│  ├─ places/{NearbyExplorer,NearbySearch,NearbyMap,PlaceCard,PlaceList,CategoryChips}.tsx
│  ├─ hotspot/{HotspotDashboard,ClusterPanel,ClusterNearby,StatsStrip}.tsx
│  ├─ reviews/{ReviewList,ReviewForm,StarRating}.tsx
│  ├─ auth/{AuthForm,UserMenu}.tsx
│  └─ ui/{Button,Sheet,Skeleton,Toast,EmptyState}.tsx
├─ lib/
│  ├─ supabase/{client,server,admin}.ts
│  ├─ validation/{places,reviews,favorites,analysis}.ts
│  ├─ geo/{distance,bbox,format}.ts
│  ├─ hours.ts                       # wrapper is_open_now untuk UI
│  ├─ http/{ok,fail,errors,requestId}.ts
│  └─ config.ts                      # BBOX, center, default radius
├─ scripts/
│  ├─ ingest_overture.py
│  ├─ ingest_osm.py
│  ├─ normalize_hours.ts
│  ├─ label_clusters.ts
│  ├─ analyze.py                     # CLI pnpm analyze via DATABASE_URL
│  └─ analyze.sql
├─ supabase/
│  ├─ migrations/*.sql
│  └─ seed.sql
├─ tests/
│  ├─ unit/*.test.ts
│  └─ e2e/*.spec.ts
├─ types/database.ts                 # hasil `supabase gen types`
├─ .env.example
└─ (7 dokumen ini di root)
```

---

## 5. Alur Data

### 5.1 Ingesti (batch, di luar request)

```mermaid
sequenceDiagram
    participant Dev as Operator/CI
    participant O as ingest_overture.py
    participant S as ingest_osm.py
    participant SRC as Overture S3 / Overpass
    participant API as PostgREST (service_role)
    participant PG as places
    participant H as normalize_hours.ts

    Dev->>O: pnpm data:overture
    O->>SRC: read_parquet (bbox + confidence)
    SRC-->>O: ~8k baris kuliner
    O->>O: map kategori (7 slug)
    O->>API: upsert on (source, source_id)
    API->>PG: insert/update
    Dev->>S: pnpm data:osm
    S->>SRC: query Overpass (bbox)
    S->>API: rpc upsert_osm_places (dedupe 30 m)
    API->>PG: insert/update
    Dev->>H: pnpm data:hours
    H->>API: rpc update_places_hours
    API->>PG: update hours jsonb
    H-->>Dev: ringkasan (x% berhasil diparse)
```

**Idempotensi:** `upsert` berbasis `(source, source_id)`; POI yang hilang dari sumber ditandai `is_active = false`, bukan dihapus (agar favorit/ulasan tidak hilang).

### 5.2 Analisis Hotspot (batch)

```mermaid
sequenceDiagram
    participant CI as GitHub Actions (cron)
    participant API as POST /analysis/run
    participant DB as Postgres
    participant F as run_analysis()

    CI->>API: POST + x-analysis-secret
    API->>DB: claim_analysis_run_slot() (3 request per jam)
    API->>DB: select run_analysis(500,300,8)
    DB->>F: eksekusi
    F->>F: grid + count + kategori dominan
    F->>F: P90/P25 -> class
    F->>F: ST_ClusterDBSCAN -> hull
    F->>DB: insert grid_cells, hotspot_clusters
    F->>DB: update analysis_runs = success
    DB-->>API: run_id
    API->>DB: baca status run dari analysis_runs
    API-->>CI: 200 {run_id, status: success} atau 500 dengan metadata run
```

**Konsistensi:** UI hanya membaca run dengan `status = 'success'` terbaru. Run yang gagal tidak menimpa data lama.

`pnpm analyze` menjalankan `scripts/analyze.sql` langsung di Postgres via `DATABASE_URL` dan membaca status dari `analysis_runs`.

`pnpm data:cluster-labels --dry-run` memeriksa kandidat label pada run sukses terbaru tanpa memanggil penyedia atau menulis data. `pnpm data:cluster-labels --apply` menjalankan lookup manual pada centroid klaster dengan ≥ 20 POI. Skrip memakai satu proses berurutan, cache `geocode_cache`, dan maksimal 25 lookup baru per eksekusi. Publikasikan atribusi © OpenStreetMap contributors untuk label yang diambil dari Nominatim. Lihat [kebijakan penggunaan Nominatim](https://operations.osmfoundation.org/policies/nominatim/) sebelum mengaktifkan lookup publik. Jangan jadwalkan batch ini ke endpoint publik.

### 5.3 Pencarian Terdekat (realtime)

```mermaid
sequenceDiagram
    participant U as Browser
    participant P as app/page.tsx
    participant Q as TanStack Query
    participant A as GET /places/nearby
    participant DB as Postgres

    U->>P: klik "Lokasi saya"
    P->>U: navigator.geolocation
    U-->>P: {lat,lng,accuracy}
    P->>Q: query key ["nearby",lat,lng,radius,filters]
    Q->>A: GET /places/nearby?...
    A->>A: parse & validasi Zod
    A->>DB: rpc nearby_places(...)
    DB-->>A: rows (ST_DWithin + KNN)
    A-->>Q: {data, meta}
    Q-->>P: render marker + PlaceList
```

**Cache:** TanStack Query `staleTime = 30 detik`, `gcTime = 5 menit`. Posisi pengguna dibulatkan 4 desimal (±11 m) untuk *query key* guna mengurangi request berulang.

### 5.4 Membuka / Memperbarui Ulasan

```mermaid
sequenceDiagram
    participant U as User (login)
    participant F as ReviewForm
    participant A as POST /places/{id}/reviews
    participant PG as Postgres
    participant T as refresh_place_rating()

    U->>F: rating + teks
    F->>A: body tervalidasi
    A->>PG: insert ... on conflict (place_id,user_id) do update
    PG->>T: trigger AFTER INSERT/UPDATE
    T->>PG: update places.rating_avg, rating_count
    A-->>F: 200 {review, place_rating}
    F->>F: invalidate ["place", id] & ["reviews", id]
```

### 5.5 Render Layer Hotspot

```mermaid
sequenceDiagram
    participant U as Browser
    participant M as HotspotLayer
    participant A as GET /grid + /hotspots
    participant DB as Postgres

    U->>M: toggle "Kepadatan"
    M->>A: GET /grid?bbox=...&limit=...&offset=...
    A->>DB: grid_geojson(...) / hotspots_list(...)
    DB-->>A: GeoJSON features
    A-->>M: FeatureCollection + thresholds
    M->>M: warna per class (YlOrRd) + tooltip
```

**Cache HTTP:** `s-maxage=3600, stale-while-revalidate=86400` karena data hanya berubah saat run baru.

`GridLayer` membaca bbox viewport setelah peta berhenti bergerak. TanStack Query menyimpan hasil per bbox. Jika respons lebih dari satu halaman, klien menggabungkan halaman hanya selama `run_id` sama. Grid menggunakan ambang seluruh run untuk mewarnai sel di Canvas.

`HotspotLayer` membaca klaster dari `/hotspots` dan menggambar cincin poligon pada pane di atas grid. Label klaster ditambatkan ke centroid. `HotspotLegend` memakai ukuran sel, persentil, dan `computed_at` dari respons grid yang sedang ditampilkan.

Di `/terdekat`, TanStack Query memperluas radius berdasarkan respons API yang berhasil dan menghentikan pencarian segera setelah menemukan minimal lima tempat atau mencapai batas radius. Pencarian nama memakai `GET /api/v1/places`. Tautan lama seperti `/?lat=…&lng=…&radius=…` diteruskan ke `/terdekat`.

`LayerToggle` mengubah visibilitas tiga layer secara independen. Pane grid (350) dan klaster (450) tetap ada selama peta terbuka agar renderer bisa dipakai kembali saat layer dinyalakan. Pin POI memakai pane marker Leaflet (600), diikuti penanda lokasi pengguna (625). Di `/hotspot`, `ViewportPlaceMarkers` mengambil maksimal 20 POI dari `/places/nearby` dalam radius 1 km setelah pusat peta berubah.

Pada `/hotspot`, `HotspotLayer` menggambar lingkaran Leaflet di centroid dan memetakan `density_per_km2` ke empat warna berdasarkan rentang data run aktif. Poligon PostGIS tetap menjadi dasar analisis. `StatsStrip` di bagian Ringkasan peta membaca `/stats/summary`. Memilih kawasan membuka `ClusterPanel` dan memuat `/hotspots/{clusterId}`. Detail hanya digabungkan jika `run_id` sama karena ID klaster dapat dipakai ulang pada run baru. `ClusterNearby` memakai `/places/nearby` dengan centroid klaster dan radius standar 1 km.

Daftar klaster memakai `hotspots_list`, panel membaca `hotspot_detail`, dan strip statistik memakai `stats_summary`. Rincian tempat dalam panel mengikuti data POI aktif, dengan cache 10 menit seperti statistik.

---

## 6. Lapisan & Tanggung Jawab

| Lapisan | Folder | Boleh mengakses | Larangan |
|---|---|---|---|
| **UI (RSC)** | `app/**/page.tsx` | `lib/supabase/server`, fetch internal | Jangan query PostGIS langsung dari client |
| **UI (client)** | `components/**` | Supabase browser client (auth, tabel ber-RLS) | Jangan pakai service-role key |
| **API** | `app/api/**` | `lib/*`, Postgres via supabase-js | Jangan render JSX |
| **Domain** | `lib/**` | — | Jangan tulis SQL string dengan interpolasi |
| **Data/Jog** | `scripts/**`, `supabase/**` | DATABASE_URL / service-role | Jangan commit kredensial |

**Aturan query:** semua query ke `places` untuk kebutuhan geospasial memakai RPC (`nearby_places`, dsb.) agar rencana eksekusi stabil dan RLS konsisten. Query tabel langsung hanya untuk CRUD sederhana (favorit, ulasan, profil).

---

Pencarian nama mengirim filter jam buka ke `search_places` sebelum penghitungan total dan paginasi.

## 7. Keamanan

| Area | Kontrol |
|---|---|
| Autentikasi | Supabase Auth (email+password / magic link), cookie `@supabase/ssr` dengan `SameSite=Lax` dan `Secure` di produksi |
| Otorisasi halaman | `/terdekat`, `/hotspot`, dan `/favorit` memverifikasi akun di Server Component dan mengarahkan pengunjung ke `/masuk` dengan tujuan lokal `next`. |
| Otorisasi data | RLS di setiap tabel; policy `auth.uid() = user_id` |
| Data master | Hanya `service_role` (server) — tidak pernah dikirim ke browser |
| Input | Zod di setiap route handler dan form |
| Rate limit | Per IP & per user (lihat API.md §5) |
| Privasi lokasi | Tidak dipersist; hanya di state React + `sessionStorage` |
| Secret | `.env.local` (tidak di-commit), `ANALYSIS_SECRET` untuk endpoint batch |
| Header | CSP (map tiles, Supabase), `Referrer-Policy: strict-origin-when-cross-origin` |
| Dependency | `pnpm audit` di CI, dependabot mingguan |
| SQL | Semua parameter lewat RPC argumen / prepared statement |

Header membaca cookie per request. Identitas diverifikasi lewat `getClaims()` sebelum nama profil dibaca. Server Action `signOut` menggunakan scope `local`. Saat cookie sesi sudah bersih, aplikasi mengarahkan browser ke peta.

### Kebijakan CSP

```
default-src 'self';
img-src 'self' data: https://*.basemaps.cartocdn.com https://tile.openstreetmap.org;
connect-src 'self' https://*.supabase.co;
style-src 'self' 'unsafe-inline';
script-src 'self' 'unsafe-inline';
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
```

---

Bootstrap Next.js memakai skrip inline. Mode pengembangan juga mengizinkan `unsafe-eval` untuk debugger. Rate limit pencarian dipasang di Vercel WAF. Favorit, ulasan, dan analisis memakai kuota transaksi Postgres.

## 8. Strategi Caching

| Data | Lokasi | TTL | Invalidasi |
|---|---|---|---|
| Nearby | TanStack Query | 30 s | ganti filter/radius/posisi |
| Detail POI | RSC + `revalidate = 300` | 5 mnt | setelah ulasan baru |
| Kategori | TanStack Query | 1 jam | jarang berubah |
| Grid & hotspot | CDN + `s-maxage=3600` | 1 jam | `revalidatePath('/hotspot')` setelah run |
| Statistik | CDN | 10 mnt | setelah run |
| Reverse geocode | tabel `geocode_cache` / memori | 24 jam | — |

---

## 9. Deployment

```mermaid
flowchart LR
    GH["GitHub main"] -->|push| CI["GitHub Actions<br/>lint · typecheck · test · build"]
    CI -->|deploy| VC["Vercel<br/>(Next.js)"]
    CI -->|supabase db push| SB["Supabase project"]
    CRON["Actions schedule<br/>mingguan"] -->|POST /api/v1/analysis/run| VC
```

- **Preview** per PR (Vercel), memakai Supabase branch bila tersedia.
- **Analisis hotspot** dijadwalkan setiap Senin pukul 03.17 WIB (`17 20 * * 0` UTC) lewat `.github/workflows/weekly-analysis.yml`. Jalankan manual dari **Actions → Analisis hotspot mingguan → Run workflow** pada branch `main` setelah deploy.
- Pada deployment produksi (M5-06), isi variable Actions `ANALYSIS_BASE_URL` dengan origin HTTPS produksi dan secret Actions `ANALYSIS_SECRET` dengan nilai yang sama seperti environment produksi. Jadwal melewati job selama URL belum disetel. Eksekusi manual tanpa konfigurasi gagal dengan pesan konfigurasi.
- Workflow mengirim satu `POST /api/v1/analysis/run` dengan `{}` agar memakai parameter metodologi default. Respons harus mengonfirmasi run sukses. Jika timeout atau koneksi terputus, periksa log aplikasi dan `analysis_runs` sebelum menjalankan ulang karena server mungkin sudah menerima request.
- **Rollback:** Vercel *instant rollback*; migrasi DB bersifat *forward-only* (tulis migrasi koreksi).
- **Health check** `/api/v1/health` dipantau uptime monitor gratis.

---

## 10. Observabilitas

| Aspek | Implementasi |
|---|---|
| Request log | `console.log` JSON (`request_id`, `route`, `ms`, `status`) — dibaca Vercel Logs |
| Error | `error.tsx` per segmen + `Sentry` (opsional) |
| Query lambat | `pg_stat_statements`; target nearby P95 < 400 ms |
| Metrik data | `/health` memuat `place_count`, `latest_run` |
| Audit analisis | tabel `analysis_runs` menyimpan parameter & hasil agregat |

---

## 11. Kinerja

| Teknik | Efek |
|---|---|
| GiST index + `ST_DWithin` | Query radius memakai index, bukan sequential scan |
| KNN `<->` | Urut jarak tanpa `ORDER BY distance` hasil hitung penuh |
| `LIMIT 20` + payload ramping | Respons < 80 KB |
| Precompute grid | Layer kepadatan tidak menghitung agregasi saat request |
| Dynamic import peta | Leaflet tidak memblokir LCP halaman |
| `next/image` + placeholder | Foto POI (bila ada) tidak memperlambat |
| RSC untuk detail | HTML siap saji, SEO baik |

---

## 12. Batasan yang Diterima

1. **Hotspot tidak real-time** — bergantung pada run terakhir; UI menampilkan `computed_at`.
2. **Satu wilayah studi** — bbox dikunci di `lib/config.ts`; multi-kota butuh refactor parameter.
3. **Tanpa rating eksternal** — POI baru tampil tanpa rating sampai ada ulasan.
4. **DBSCAN parameter tetap** — perubahan `eps`/`minpoints` menghasilkan run baru (bisa dibandingkan).
5. **Free tier** — DB 500 MB membatasi jumlah run yang disimpan (retensi 5 run).

---

## 13. Keputusan Arsitektur (ADR Ringkas)

| # | Keputusan | Alasan | Konsekuensi |
|---|---|---|---|
| ADR-01 | Monolit Next.js, bukan microservice | Skala proyek kecil, satu tim | Tidak bisa scale komponen terpisah |
| ADR-02 | PostGIS untuk semua geoproses | Akurasi, index, SQL deklaratif | Ketergantungan pada Supabase |
| ADR-03 | Overture sebagai sumber utama | Gratis, bulk, kaya atribut | Tanpa rating/ulasan |
| ADR-04 | Grid + DBSCAN (bukan KDE) | Mudah dijelaskan & divisualkan sebagai poligon | Resolusi terbatas ukuran sel |
| ADR-05 | Leaflet, bukan Mapbox GL | Tanpa token, ringan | Tanpa vektor 3D |
| ADR-06 | Analisis disimpan per `run_id` | Reproduksibel & bisa dibandingkan | Data bertambah, perlu retensi |
| ADR-07 | Rating dari ulasan pengguna | Legal & gratis | Cold start |
