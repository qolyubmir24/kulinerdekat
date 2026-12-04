# API — KulinerDekat

> **Versi:** v1 · **Base URL:** `/api/v1`
> **Format:** JSON (`application/json; charset=utf-8`)
> **Dokumen terkait:** [DATABASE.md](./DATABASE.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [DESIGN.md](./DESIGN.md)

---

## 1. Konvensi

### 1.1 Envelope Respons

**Sukses**

```json
{
  "data": {},
  "meta": { "request_id": "req_01HZX...", "took_ms": 12 }
}
```

**Error**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Parameter 'lat' wajib berupa angka antara -90 dan 90",
    "details": [{ "field": "lat", "issue": "invalid_type" }]
  },
  "meta": { "request_id": "req_01HZX..." }
}
```

`data` boleh berupa objek atau array. Untuk daftar, `meta` memuat paginasi.

### 1.2 Kode Error

| HTTP | `code` | Kapan |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Query/body tidak lolos Zod |
| 401 | `UNAUTHORIZED` | Token tidak ada / kedaluwarsa |
| 403 | `FORBIDDEN` | RLS menolak atau secret salah |
| 404 | `NOT_FOUND` | POI / klaster tidak ada |
| 409 | `CONFLICT` | Favorit duplikat (idempoten → tetap 200) |
| 422 | `UNPROCESSABLE` | Nilai valid tapi tidak masuk akal (mis. radius 0) |
| 429 | `RATE_LIMITED` | Melebihi kuota |
| 500 | `INTERNAL_ERROR` | Kesalahan tak terduga |
| 503 | `DATA_UNAVAILABLE` | Analisis belum pernah dijalankan |

### 1.3 Paginasi

Gunakan `limit` dan `offset` sesuai batas per endpoint.

```json
"meta": {
  "total": 187,
  "limit": 20,
  "offset": 0,
  "has_more": true
}
```

### 1.4 Autentikasi

| Klien | Cara |
|---|---|
| Browser (Next.js) | Cookie sesi Supabase (`@supabase/ssr`), otomatis |
| Skrip/eksternal | `Authorization: Bearer <access_token>` |

Endpoint bertanda 🔒 memerlukan autentikasi. Endpoint bertanda 🔑 memerlukan header `x-analysis-secret`.

### 1.5 Zona Waktu & Satuan

- Semua timestamp: ISO-8601 UTC (`2026-12-01T04:00:00Z`).
- Jarak: meter (integer pada kolom `distance_m`).
- Koordinat: WGS84 desimal (EPSG:4326).
- `is_open_now` dievaluasi terhadap `Asia/Jakarta`.

---

## 2. Ringkasan Endpoint

| Method | Path | Auth | Tujuan |
|---|---|---|---|
| GET | `/places/nearby` | — | POI terdekat dari suatu titik |
| GET | `/places` | — | Cari POI berdasarkan nama / bbox |
| GET | `/places/{id}` | — | Detail satu POI |
| GET | `/places/{id}/reviews` | — | Daftar ulasan POI |
| POST | `/places/{id}/reviews` | 🔒 | Buat / ubah ulasan sendiri |
| DELETE | `/reviews/{id}` | 🔒 | Hapus ulasan sendiri |
| GET | `/categories` | — | Daftar kategori |
| GET | `/grid` | — | Sel grid kepadatan |
| GET | `/hotspots` | — | Klaster hotspot |
| GET | `/hotspots/{clusterId}` | — | Detail klaster |
| GET | `/stats/summary` | — | Statistik ringkas |
| GET | `/favorites` | 🔒 | Favorit milik user |
| POST | `/favorites` | 🔒 | Tambah favorit |
| DELETE | `/favorites/{placeId}` | 🔒 | Hapus favorit |
| GET | `/profile` | 🔒 | Profil milik user |
| PATCH | `/profile` | 🔒 | Ubah nama tampilan |
| GET | `/geocode/reverse` | — | Alamat dari koordinat (proxy Nominatim) |
| POST | `/analysis/run` | 🔑 | Jalankan ulang analisis spasial |
| GET | `/health` | — | Status layanan & data |

---

## 3. Detail Endpoint

### 3.1 `GET /places/nearby`

Mengembalikan POI dalam radius, terurut jarak (KNN `<->`).

**Query**

| Param | Tipe | Default | Validasi |
|---|---|---|---|
| `lat` | number | **wajib** | -90…90 |
| `lng` | number | **wajib** | -180…180 |
| `radius` | int (m) | `1000` | 250…5000 |
| `categories` | csv | — | subset slug kategori |
| `open_only` | bool | `false` | `true`/`false` |
| `limit` | int | `20` | 1…50 |
| `offset` | int | `0` | ≥ 0 |

**Contoh**

```
GET /api/v1/places/nearby?lat=-7.7971&lng=110.3705&radius=800&categories=kafe,restoran&open_only=true&limit=2
```

```json
{
  "data": [
    {
      "id": "0f9d2c1e-6b0a-4c7e-9a51-2f7b7d0f4a11",
      "name": "Kopi Klotok",
      "category": { "slug": "kafe", "label": "Kafe" },
      "address": "Jl. Kaliurang KM 5, Sleman",
      "lat": -7.7502,
      "lng": 110.3861,
      "distance_m": 212,
      "rating": { "avg": 4.6, "count": 18 },
      "is_open_now": true,
      "price_level": 2,
      "thumbnail": null
    },
    {
      "id": "6a1e3b90-2c44-4d1f-8f2e-91c0a0b3d2e4",
      "name": "Warung Nasi Bu Tini",
      "category": { "slug": "warung", "label": "Warung" },
      "address": "Jl. Sagan No. 12",
      "lat": -7.7921,
      "lng": 110.3722,
      "distance_m": 318,
      "rating": { "avg": 0, "count": 0 },
      "is_open_now": null,
      "price_level": 1,
      "thumbnail": null
    }
  ],
  "meta": {
    "request_id": "req_01HZX3...",
    "took_ms": 24,
    "total": 42,
    "limit": 2,
    "offset": 0,
    "has_more": true,
    "radius_m": 800,
    "origin": { "lat": -7.7971, "lng": 110.3705 }
  }
}
```

**Implementasi:** `rpc('nearby_places', …)` — lihat [DATABASE.md §5.3](./DATABASE.md#53-nearby_places).
`total` dihitung dengan query `count(*)` terpisah yang memakai filter sama tanpa `limit`.

---

### 3.2 `GET /places`

Pencarian nama dan/atau bbox (untuk menjelajah peta tanpa lokasi).

| Param | Tipe | Default | Keterangan |
|---|---|---|---|
| `q` | string | — | min. 2 karakter, pencarian `ILIKE '%q%'` |
| `bbox` | csv | — | `minLng,minLat,maxLng,maxLat` |
| `categories` | csv | — | filter kategori |
| `open_only` | bool | `false` | Filter tempat sebelum penghitungan total dan paginasi; jam yang belum diketahui tetap disertakan. |
| `sort` | enum | `relevance` | `relevance` \| `rating` \| `name` |
| `limit` / `offset` | int | 20 / 0 | maks 50 |

```
GET /api/v1/places?q=nasi&bbox=110.34,-7.82,110.40,-7.78&sort=rating&limit=3
```

```json
{
  "data": [
    {
      "id": "…",
      "name": "Nasi Goreng Sagan",
      "category": { "slug": "restoran", "label": "Restoran" },
      "address": "Jl. Sagan I No. 3",
      "lat": -7.7908,
      "lng": 110.3741,
      "rating": { "avg": 4.8, "count": 9 },
      "is_open_now": true,
      "price_level": 2
    }
  ],
  "meta": {
    "request_id": "…",
    "took_ms": 42,
    "total": 3,
    "limit": 3,
    "offset": 0,
    "has_more": false
  }
}
```

> Minimal salah satu dari `q` atau `bbox` wajib diisi; keduanya kosong → `400 VALIDATION_ERROR` (mencegah full-table scan). `q` dan `bbox` boleh digabung.
>
> - `sort=relevance`: `similarity(name, q)` bila `q` ada, lalu rating tertinggi; tanpa `q` sama dengan `rating`.
> - `%`, `_`, dan `\` pada `q` diperlakukan literal, bukan wildcard.
> - `meta` selalu memuat `request_id`, `took_ms`, `total`, `limit`, `offset`, `has_more`.

---

### 3.3 `GET /places/{id}`

```json
{
  "data": {
    "id": "0f9d2c1e-6b0a-4c7e-9a51-2f7b7d0f4a11",
    "name": "Kopi Klotok",
    "category": { "slug": "kafe", "label": "Kafe" },
    "address": "Jl. Kaliurang KM 5, Sleman",
    "lat": -7.7502,
    "lng": 110.3861,
    "phone": "+62 811 000 000",
    "website": "https://contoh.id",
    "hours": {
      "raw": "Mo-Su 08:00-22:00",
      "rules": [{ "days": [1,2,3,4,5,6,7], "open": "08:00", "close": "22:00" }]
    },
    "is_open_now": true,
    "rating": { "avg": 4.6, "count": 18 },
    "price_level": 2,
    "source": { "name": "overture", "id": "08f19c…" },
    "distance_m": null,
    "is_favorite": false,
    "created_at": "2026-11-20T02:11:00Z"
  },
  "meta": { "request_id": "…", "took_ms": 18 }
}
```

- `distance_m` diisi bila request menyertakan `?lat=&lng=` (harus berpasangan; jika tidak → `400 VALIDATION_ERROR`).
- `is_favorite` diisi bila pengguna login (selain itu `false`).
- `hours` dan `is_open_now` bernilai `null` bila data jam buka tidak ada — **bukan** berarti tutup.
- `{id}` bukan UUID valid, atau tempat tidak aktif/tidak ada → `404 NOT_FOUND`.

---

### 3.4 `GET /places/{id}/reviews`

Ulasan tempat aktif dapat dibaca oleh tamu. `is_mine` dihitung dari identitas terverifikasi jika sesi tersedia, dan respons memakai `Cache-Control: private, no-store`.

| Param | Default | Keterangan |
|---|---|---|
| `limit` | 10 | maks 50 |
| `offset` | 0 | |
| `sort` | `recent` | `recent` \| `rating_desc` \| `rating_asc` |

```json
{
  "data": [
    {
      "id": "b31c…",
      "rating": 5,
      "body": "Kopinya enak, tempatnya nyaman untuk kerja.",
      "author": { "display_name": "rani", "avatar_url": null },
      "is_mine": false,
      "created_at": "2026-11-28T09:12:00Z",
      "updated_at": "2026-11-28T09:12:00Z"
    }
  ],
  "meta": {
    "request_id": "…",
    "total": 18,
    "summary": { "avg": 4.6, "1": 0, "2": 1, "3": 2, "4": 5, "5": 10 },
    "limit": 10,
    "offset": 0,
    "has_more": true
  }
}
```

### 3.5 `POST /places/{id}/reviews` 🔒

Satu ulasan per user per POI. Jika sudah ada → **update** (idempoten).

**Body**

```json
{ "rating": 4, "body": "Enak, porsi besar." }
```

**Validasi:** `rating` int 1–5; `body` string ≤ 500 karakter (boleh kosong).

**Respons `201`** (baru) / **`200`** (update)

```json
{
  "data": {
    "id": "b31c…",
    "rating": 4,
    "body": "Enak, porsi besar.",
    "created_at": "2026-12-01T03:00:00Z",
    "updated_at": "2026-12-01T03:00:00Z"
  },
  "meta": { "request_id": "…", "place_rating": { "avg": 4.5, "count": 19 } }
}
```

### 3.6 `DELETE /reviews/{id}` 🔒

`204 No Content` dengan `X-Request-ID`. Hanya pemilik (RLS). ID yang tidak ditemukan pada akun pemanggil menghasilkan `404`. Rating POI otomatis dihitung ulang oleh trigger.

---

### 3.7 `GET /categories`

```json
{
  "data": [
    { "slug": "restoran", "label": "Restoran", "icon": "utensils", "color": "#F59E0B", "place_count": 6375 },
    { "slug": "kafe", "label": "Kafe", "icon": "coffee", "color": "#14B8A6", "place_count": 2191 }
  ],
  "meta": { "request_id": "req_01HZX...", "total": 7, "took_ms": 4 }
}
```

- `color` identik dengan token `--color-cat-*` (DESIGN §2.1) dan pin peta.
- `place_count` hanya menghitung `places.is_active = true`.
- **Cache 1 jam:** `Cache-Control: public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400` + Next Data Cache (`revalidate: 3600`, tag `categories`). Setelah mengubah kategori, panggil revalidasi tag.

---

### 3.8 `GET /grid`

Sel grid dari **run terakhir** yang sukses, dibaca melalui `grid_geojson()`.

| Param | Default | Keterangan |
|---|---|---|
| `bbox` | bbox studi | `minLng,minLat,maxLng,maxLat`. Mengambil sel yang beririsan dengan area. |
| `class` | — | `hotspot` \| `normal` \| `quiet` |
| `limit` | 1000 | maks 2500 |
| `offset` | 0 | Jumlah sel yang dilewati dalam urutan `cell_key`. |

**Respons** — geometri dikirim sebagai GeoJSON `Polygon`:

```json
{
  "data": {
    "type": "FeatureCollection",
    "features": [
      {
        "type": "Feature",
        "id": "430000_9137500",
        "properties": {
          "poi_count": 31,
          "density_per_km2": 124,
          "class": "hotspot",
          "dominant_category": "kafe",
          "cluster_id": 3
        },
        "geometry": { "type": "Polygon", "coordinates": [[[110.34,-7.80],[110.345,-7.80],[110.345,-7.795],[110.34,-7.795],[110.34,-7.80]]] }
      }
    ]
  },
  "meta": {
    "request_id": "req_01HZX…",
    "run_id": "9c2f…",
    "computed_at": "2026-11-30T17:00:00Z",
    "cell_size_m": 500,
    "thresholds": { "p10": 0, "p25": 1, "p75": 7, "p90": 12 },
    "total": 2411,
    "returned": 842
  }
}
```

`total` menghitung semua sel yang cocok dengan filter sebelum paginasi. `returned` adalah panjang `features` pada halaman ini. Untuk mengambil halaman berikutnya, tambahkan `returned` ke `offset` hingga mencapai `total`. Jika `run_id` berubah antarhalaman, mulai ulang dari offset 0. Bbox yang valid tanpa sel menghasilkan `200` dengan `features: []`.

Ambang persentil berlaku untuk seluruh run, sehingga legenda tetap konsisten ketika bbox, kelas, atau halaman berubah.

Respons sukses dapat disimpan CDN selama satu jam. Request yang menyertakan `x-request-id` melewati cache bersama agar ID tersebut tetap muncul dalam respons.

> **Dua tingkat informasi:** `properties.class` adalah kelas kategorikal (`hotspot` / `normal` / `quiet`) untuk styling garis & filter, sedangkan warna 5 tingkat pada legenda dihitung dari `poi_count` memakai ambang persentil di `meta.thresholds`. Ini memungkinkan peta menampilkan gradasi halus tanpa menyimpan 5 kelas di database.

> Jika belum ada run sukses → `503 DATA_UNAVAILABLE`.

---

### 3.9 `GET /hotspots`

Klaster dari run sukses terakhir, dibaca lewat `hotspots_list()`.

| Param | Default | Keterangan |
|---|---|---|
| `bbox` | — | `minLng,minLat,maxLng,maxLat`, mengambil poligon yang beririsan |
| `min_places` | 20 | bilangan bulat positif, hanya klaster ≥ N POI |
| `sort` | `density` | `density` \| `places` \| `area`, terbesar lebih dahulu |
| `limit` | 50 | 1–250 |

```json
{
  "data": [
    {
      "cluster_id": 3,
      "label": "Kawasan Malioboro",
      "poi_count": 87,
      "area_km2": 0.42,
      "density_per_km2": 207.1,
      "dominant_category": { "slug": "restoran", "label": "Restoran" },
      "centroid": { "lat": -7.7926, "lng": 110.3657 },
      "geom": { "type": "MultiPolygon", "coordinates": [[[[110.36,-7.79], "…"]]] }
    }
  ],
  "meta": { "request_id": "req_01HZX…", "run_id": "9c2f…", "computed_at": "2026-11-30T17:00:00Z", "total": 14, "thresholds": { "eps_m": 300, "minpoints": 8 } }
}
```

> `label` diisi hasil *reverse geocode* centroid klaster (kelurahan/kecamatan) setelah analisis lewat `pnpm data:cluster-labels --apply`. Selama nama kawasan belum tersedia, API mengembalikan `"Klaster #3"`. Tampilkan atribusi © OpenStreetMap contributors bersama nama yang diambil dari Nominatim.

`total` dihitung setelah filter dan sebelum `limit`. Jika nilai pengurutan sama, ID klaster terkecil muncul lebih dahulu. Bbox yang valid tanpa klaster menghasilkan `200` dengan `data: []`.

### 3.10 `GET /hotspots/{clusterId}`

Detail dari run sukses terakhir lewat `hotspot_detail()`. ID klaster adalah bilangan bulat nonnegatif, termasuk `0`. ID yang salah format atau tidak ada menghasilkan `404 NOT_FOUND`.

```json
{
  "data": {
    "cluster_id": 3,
    "label": "Kawasan Malioboro",
    "poi_count": 87,
    "area_km2": 0.42,
    "density_per_km2": 207.1,
    "dominant_category": { "slug": "restoran", "label": "Restoran" },
    "category_breakdown": [
      { "slug": "restoran", "label": "Restoran", "count": 41 },
      { "slug": "kafe", "label": "Kafe", "count": 22 },
      { "slug": "cepat_saji", "label": "Cepat Saji", "count": 14 }
    ],
    "top_places": [
      { "id": "…", "name": "Gudeg Yu Djum", "rating": { "avg": 4.7, "count": 31 } }
    ]
  },
  "meta": { "request_id": "req_01HZX…", "run_id": "9c2f…", "computed_at": "2026-11-30T17:00:00Z" }
}
```

`poi_count` dan `dominant_category` berasal dari snapshot klaster DBSCAN. `category_breakdown` dan maksimal lima `top_places` memakai POI aktif yang berada di dalam atau pada tepi poligon klaster, sehingga jumlahnya dapat berbeda dari `poi_count`. Daftar tempat diurutkan menurut rating, jumlah ulasan, nama, lalu ID.

---

### 3.11 `GET /stats/summary`

```json
{
  "data": {
    "total_places": 18432,
    "hotspot_cells": 241,
    "quiet_cells": 604,
    "clusters": 14,
    "area_km2": 5.86,
    "computed_at": "2026-11-30T17:00:00Z"
  },
  "meta": { "request_id": "…" }
}
```

Sumber: `rpc('stats_summary')` — lihat [DATABASE.md §5.6](./DATABASE.md#56-stats_summary).

`total_places`, `hotspot_cells`, dan `quiet_cells` berasal dari run sukses terakhir. `clusters` menghitung klaster hotspot dengan ≥ 20 POI. `area_km2` mengukur luas gabungan poligon klaster tersebut, dengan area tumpang tindih dihitung sekali. Ketiga endpoint pada §3.9–3.11 mengembalikan `503 DATA_UNAVAILABLE` jika belum ada run sukses.

---

### 3.12 `GET /favorites` 🔒

Mengembalikan tempat aktif milik akun terverifikasi, diurutkan dari waktu simpan terbaru. `limit` default 20 (1–50) dan `offset` default 0. Opsional `place_ids` menerima maksimal 50 UUID dipisah koma untuk membaca status favorit tempat yang sedang tampil. Respons menggunakan `Cache-Control: private, no-store`.

```json
{
  "data": [
    {
      "place": {
        "id": "…",
        "name": "Kopi Klotok",
        "category": { "slug": "kafe", "label": "Kafe" },
        "lat": -7.7502,
        "lng": 110.3861,
        "rating": { "avg": 4.6, "count": 18 }
      },
      "created_at": "2026-11-29T11:00:00Z"
    }
  ],
  "meta": { "request_id": "…", "total": 1, "limit": 20, "offset": 0, "has_more": false }
}
```

### 3.13 `POST /favorites` 🔒

**Body** `{ "place_id": "uuid" }` → `201` `{ "data": { "place_id": "…", "created_at": "…" } }`

Idempoten: jika sudah ada → `200` dengan data yang sama. Tempat tidak aktif atau tidak ditemukan menghasilkan `404`. Jika favorit dihapus bersamaan sebelum respons duplikat bisa dibaca, server mengembalikan `409`.

### 3.14 `DELETE /favorites/{placeId}` 🔒

`204 No Content` dengan `X-Request-ID`. Tidak ada → `404 NOT_FOUND`.

---

### 3.15 `GET /profile` 🔒

Mengembalikan profil dan jumlah ulasan serta favorit milik akun terverifikasi. Respons profil memakai `Cache-Control: private, no-store`. Sesi hilang atau token tidak valid menghasilkan `401 UNAUTHORIZED`. Akun terverifikasi tanpa baris profil menghasilkan `404 NOT_FOUND`.

```json
{
  "data": {
    "id": "1c9c…",
    "display_name": "rani",
    "avatar_url": null,
    "review_count": 4,
    "favorite_count": 12,
    "created_at": "2026-11-01T08:00:00Z"
  },
  "meta": { "request_id": "…" }
}
```

### 3.16 `PATCH /profile` 🔒

**Body** `{ "display_name": "Rani P" }` — validasi 1–60 karakter, trim spasi.

```json
{ "data": { "id": "1c9c…", "display_name": "Rani P" }, "meta": { "request_id": "…" } }
```

> Menulis ke tabel `profiles` lewat RLS (`auth.uid() = id`); lihat [DATABASE.md §6](./DATABASE.md#6-rls-row-level-security).

ID berasal dari sesi atau access token terverifikasi. Field tambahan dalam body menghasilkan `400 VALIDATION_ERROR`.

---

### 3.17 `GET /geocode/reverse`

Proxy Nominatim (menghindari CORS & menegakkan `User-Agent`), di-cache 24 jam.

```
GET /api/v1/geocode/reverse?lat=-7.7956&lng=110.3695
```

```json
{
  "data": {
    "display_name": "Sosromenduran, Gedongtengen, Kota Yogyakarta, Daerah Istimewa Yogyakarta, Indonesia",
    "kelurahan": "Sosromenduran",
    "kecamatan": "Gedongtengen",
    "kota": "Kota Yogyakarta",
    "cached": false
  },
  "meta": { "source": "nominatim", "attribution": "© OpenStreetMap contributors" }
}
```

Batasan: 1 request/detik (queue server-side), tolak bbox di luar wilayah studi.

---

### 3.18 `POST /analysis/run` 🔑

Menjalankan `run_analysis()` di database. Dipakai oleh GitHub Actions (cron) atau admin.

**Header:** `x-analysis-secret: <ANALYSIS_SECRET>`

**Body (opsional)**

```json
{ "cell_size_m": 500, "eps_m": 300, "minpoints": 8 }
```

Body kosong atau `{}` memakai parameter di atas. Semua nilai harus bilangan bulat. Route menerima `cell_size_m` 250–2.147.483.647, `eps_m` 1–1.000, dan `minpoints` 1–2.147.483.647. Batas ukuran sel dan epsilon membatasi beban batch HTTP. Parameter metodologi default tetap 500/300/8.

**Respons `200` setelah analisis sukses**

```json
{
  "data": { "run_id": "9c2f…", "status": "success" },
  "meta": {
    "request_id": "req_01HZX…",
    "started_at": "2026-12-01T03:20:00Z",
    "finished_at": "2026-12-01T03:20:02Z"
  }
}
```

Route memanggil RPC dengan `service_role` dan membaca status run setelah RPC selesai. Jika run tercatat `failed`, respons `500 INTERNAL_ERROR` menyertakan `meta.run_id`, `meta.started_at`, dan `meta.finished_at`. Jika eksekusi terputus sebelum UUID tersedia, respons `500` tetap menyertakan `meta.request_id`. Detail error database tersimpan di `analysis_runs`.

JSON atau parameter yang tidak valid menghasilkan `400`. Secret yang hilang atau salah menghasilkan `403`. Setelah tiga request valid diterima dalam satu jam, route mengembalikan `429` dengan `Retry-After` dalam detik. Untuk run yang lebih berat gunakan CLI `pnpm analyze`. Operator yang perlu mengubah parameter di luar batas HTTP dapat memanggil `run_analysis()` langsung dari Postgres.

### 3.19 `GET /health`

```json
{
  "data": {
    "status": "ok",
    "db": "ok",
    "latest_run": { "id": "9c2f…", "status": "success", "computed_at": "2026-11-30T17:00:00Z" },
    "place_count": 18432,
    "version": "1.0.0"
  }
}
```

Status `503 DATA_UNAVAILABLE` jika database tidak bisa dibaca, belum ada analisis sukses, atau belum ada tempat aktif. Respons memakai `Cache-Control: no-store`.

---

## 4. Validasi (Zod)

Semua skema berada di `lib/validation/` dan dipakai **sekaligus** oleh route handler dan form.

```ts
// lib/validation/places.ts
import { z } from "zod";

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().min(250).max(5000).default(1000),
  categories: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(",").filter(Boolean) : undefined)),
  open_only: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const reviewBodySchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().max(500).optional().default(""),
});
```

---

## 5. Rate Limit

| Endpoint | Batas | Kunci |
|---|---|---|
| `/places` dan `/places/nearby` | 60/menit gabungan | IP (Vercel WAF) |
| `POST /places/{id}/reviews` | 10/menit | user |
| `POST /favorites` dan `DELETE /favorites/{placeId}` | 30/menit gabungan | user |
| `/geocode/reverse` (cadangan) | 20/menit jika diterapkan | IP |
| `/analysis/run` | 3/jam | kuota endpoint untuk semua klien dengan secret valid |

Pencarian memakai *fixed window* pada Vercel WAF, yang dapat membalas HTTP `429` sebelum permintaan masuk aplikasi. Kuota penulisan dan analisis memakai *sliding window* Postgres (`rate_limit_hits`), dengan header `Retry-After` pada respons `429`. Identitas penulisan diambil dari sesi Supabase yang terverifikasi.

---

## 6. Kontrak & Perubahan

- Perubahan **breaking** hanya boleh terjadi pada versi path baru (`/api/v2`).
- Field baru bersifat *additive* — klien wajib mengabaikan field yang tidak dikenal.
- Setiap endpoint menyertakan `meta.request_id` untuk korelasi log.
- Spesifikasi ini adalah sumber kebenaran; jika implementasi berbeda, perbaiki dokumen atau kode — jangan dibiarkan menyimpang.
