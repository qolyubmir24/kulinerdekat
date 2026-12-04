# TODO — KulinerDekat

> **Milestone aktif:** M5 — Polish & Rilis (M1 memakai baseline rilis; M4 selesai)
> **Progress:** 68 / 68 task selesai
> **Diperbarui:** 5 Desember 2026
> **Dokumen acuan:** [PRD.md](./PRD.md) · [TECH_STACK.md](./TECH_STACK.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [DATABASE.md](./DATABASE.md) · [API.md](./API.md) · [DESIGN.md](./DESIGN.md) · [AGENTS.md](./AGENTS.md)

---

## 1. Cara Pakai (wajib dibaca agent & kontributor)

1. Baca `AGENTS.md` → buka **§2 Next Up** → ambil item paling atas.
2. Baca referensi yang tertulis di baris task (kolom **Ref**) sebelum menulis kode.
3. Implementasi + test.
4. Jalankan `pnpm lint && pnpm typecheck && pnpm test && pnpm test:py`.
5. Perbarui baris task: status, PR/commit, lalu pindahkan **Next Up**.
6. Commit **kode + perubahan TODO.md dalam satu PR**, baru push.
7. Perbarui baris `Progress` dan `Diperbarui` di header.

### Arti status

| Simbol | Arti |
|---|---|
| `[ ]` | Belum dikerjakan |
| `[~]` | Sedang dikerjakan / sudah ada kode tapi belum lulus DoD |
| `[x]` | Selesai — acceptance criteria PRD **dan** DoD [AGENTS.md §9](./AGENTS.md#9-definition-of-done) terpenuhi |

> `[x]` tanpa link PR dianggap belum selesai. Jangan mencentang karena "kodenya sudah ditulis".

### Aturan kolaborasi

- Satu PR = satu update `TODO.md` (hindari konflik merge).
- Ambil task dengan mengisi kolom **Owner** sebelum mulai, agar tidak dobel.
- Jika menemukan task baru, tambahkan dengan ID lanjutan dan catat di **Log**.
- Jika terhalang, pindahkan ke **Blocker** dengan satu kalimat penyebab.

---

## 2. Next Up

Seluruh tugas M0–M5 selesai. Hasil verifikasi rilis tercatat pada log di bawah.

---

## 3. M0 — Fondasi

| ID | Task | Ref | Owner | Status | PR |
|---|---|---|---|---|---|
| M0-01 | Dokumen perencanaan (7 file + `.env.example`) | semua dok | qolyubi | [x] | [6d18ece](https://github.com/qolyubmir24/kulinerdekat/commit/6d18ece) |
| M0-02 | Init Next.js 15 + TS + Tailwind 4 + pnpm | TECH_STACK §2, §6 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |
| M0-03 | Supabase lokal/project + `postgis` + `pg_trgm` | DATABASE §3 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-04 | Migrasi `categories` + seed 7 kategori | DATABASE §4.1 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-05 | Migrasi `places` + index GiST & trigram | DATABASE §4.2 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-06 | Migrasi `profiles` + trigger `on_auth_user_created` | DATABASE §4.3 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-07 | Migrasi `favorites`, `reviews` + trigger `refresh_place_rating` | DATABASE §4.4–4.5 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-08 | Migrasi `analysis_runs`, `grid_cells`, `hotspot_clusters` | DATABASE §4.6–4.8 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-09 | Migrasi `geocode_cache`, `rate_limit_hits` | DATABASE §4.9–4.10 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-10 | Fungsi `is_open_now`, `nearby_places`, `stats_summary`, `latest_run_id` + grants | DATABASE §5, §5.7 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-11 | RLS + policy semua tabel | DATABASE §6 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-12 | `lib/config.ts` (BBOX, center peta, radius default) | ARCHITECTURE §4 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |
| M0-13 | `lib/supabase/{client,server,admin}.ts` | TECH_STACK §3.4 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |
| M0-14 | `lib/http/{ok,fail,errors,requestId}.ts` (envelope API) | API §1 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |
| M0-15 | Generate `types/database.ts` | ARCHITECTURE §3 | qolyubi | [x] | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| M0-16 | `.env.example` + validasi env (Zod) | AGENTS §7 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |
| M0-17 | Layout dasar + `globals.css` token desain + font | DESIGN §2 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |
| M0-18 | ESLint, Prettier, Vitest, CI lint/typecheck/test | AGENTS §3, §9 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |

**Kriteria selesai M0:** `pnpm dev` jalan, `supabase db push` sukses, `types/database.ts` tergenerate, CI hijau.

> **Status:** ✅ terverifikasi 2 Des 2026 pada project Supabase cloud (Singapore, session pooler). `db push` menerapkan 10 migrasi + seed; `types/database.ts` digenerate ulang; smoke test `nearby_places`, `is_open_now`, filter kategori, dan penolakan RLS/grant lulus.

---

## 4. M1 — Data

| ID | Task | Ref | Owner | Status | PR |
|---|---|---|---|---|---|
| M1-01 | `scripts/ingest_overture.py` (DuckDB, bbox + `confidence ≥ 0.5`) | DATABASE §7.1 | qolyubi | [x] | [a2738e6](https://github.com/qolyubmir24/kulinerdekat/commit/a2738e6) |
| M1-02 | Mapping kategori Overture/OSM → 7 slug + unit test | DATABASE §7.2 | qolyubi | [x] | [a2738e6](https://github.com/qolyubmir24/kulinerdekat/commit/a2738e6) |
| M1-03 | Ekstraksi streaming + upsert idempoten ke `places` (`source, source_id`) | DATABASE §7.1 | qolyubi | [x] | [a2738e6](https://github.com/qolyubmir24/kulinerdekat/commit/a2738e6) |
| M1-04 | `scripts/ingest_osm.py` (Overpass) + dedupe 30 m / similarity > 0.6 | DATABASE §7.4 | qolyubi | [x] | [c032d3e](https://github.com/qolyubmir24/kulinerdekat/commit/c032d3e) |
| M1-05 | `scripts/normalize_hours.ts` + `pnpm data:hours` | DATABASE §7.3 | qolyubi | [x] | [c032d3e](https://github.com/qolyubmir24/kulinerdekat/commit/c032d3e) |
| M1-06 | Verifikasi kualitas: `lainnya` < 5%, duplikat < 1%, POI di dalam bbox | DATABASE §10 | qolyubi | [x] | [c032d3e](https://github.com/qolyubmir24/kulinerdekat/commit/c032d3e) |
| M1-07 | `supabase/seed.sql` (10 POI contoh untuk dev) | DATABASE §9 | qolyubi | [x] | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |

**Kriteria selesai M1** memakai dataset yang tersedia untuk rilis awal, dengan ≥ 95% kategori valid dan jam buka sesuai ketersediaan sumber.

**Baseline rilis 3 Des 2026** mencakup 9.640 POI aktif (Overture 8.070 + OSM 1.560 + seed 10), dengan 317 tempat (3,3%) memiliki jam buka. Pemeriksaan kualitas sebelumnya mencatat kategori `lainnya` 0,1% dan sisa duplikat lintas sumber 0%. Keterbatasan cakupan jam buka dicatat dalam PRD.

---

## 5. M2 — LBS

| ID | Task | Ref | Owner | Status | PR |
|---|---|---|---|---|---|
| M2-01 | `MapShell` (Leaflet dynamic import, tile CARTO, attribution) | DESIGN §5 | qolyubi | [x] | [50b9279](https://github.com/qolyubmir24/kulinerdekat/commit/50b9279) |
| M2-02 | `LocateButton` + geolocation + fallback tolak izin | PRD F1 | qolyubi | [x] | [50b9279](https://github.com/qolyubmir24/kulinerdekat/commit/50b9279) |
| M2-03 | `PlaceMarkers` + sinkronisasi klik marker ↔ kartu | PRD F2 | qolyubi | [x] | [50b9279](https://github.com/qolyubmir24/kulinerdekat/commit/50b9279) |
| M2-04 | `PlaceList` + `PlaceCard` + skeleton & empty state | PRD F2, DESIGN §4.1 | qolyubi | [x] | [50b9279](https://github.com/qolyubmir24/kulinerdekat/commit/50b9279) |
| M2-05 | `GET /places/nearby` + skema Zod + envelope | API §3.1 | qolyubi | [x] | [50b9279](https://github.com/qolyubmir24/kulinerdekat/commit/50b9279) |
| M2-06 | `GET /places` (search+bbox) & `GET /places/{id}` | API §3.2–3.3 | qolyubi | [x] | [d14eb36](https://github.com/qolyubmir24/kulinerdekat/commit/d14eb36) |
| M2-07 | `RadiusSlider` + state di URL | PRD F2, DESIGN §4.3 | qolyubi | [x] | [489085d](https://github.com/qolyubmir24/kulinerdekat/commit/489085d) |
| M2-08 | `CategoryChips` + toggle `open_only` + state di URL | PRD F3 | qolyubi | [x] | [489085d](https://github.com/qolyubmir24/kulinerdekat/commit/489085d) |
| M2-09 | Halaman `/place/[id]` (jadwal, rating, mini-map, tombol rute) | PRD F5 | qolyubi | [x] | [d14eb36](https://github.com/qolyubmir24/kulinerdekat/commit/d14eb36) |
| M2-10 | `GET /categories` + cache 1 jam | API §3.7 | qolyubi | [x] | [489085d](https://github.com/qolyubmir24/kulinerdekat/commit/489085d) |
| M2-11 | Formatter jarak/angka Indonesia + unit test | AGENTS §11 | qolyubi | [x] | [50b9279](https://github.com/qolyubmir24/kulinerdekat/commit/50b9279) |

**Kriteria selesai M2:** F1–F5 lulus acceptance criteria; nearby P95 < 400 ms.

**Status 2 Des 2026:** F1–F5 fungsional (peta/nearby, filter, pencarian API, detail + 404 + gerbang
favorit). P95 `nearby_places` belum diukur pada beban nyata — diverifikasi bersama audit performa
M5-02.

---

## 6. M3 — Geospatial

| ID | Task | Ref | Owner | Status | PR |
|---|---|---|---|---|---|
| M3-01 | `scripts/analyze.sql` + `run_analysis()` (grid, persentil, DBSCAN) | DATABASE §5.4 | Codex | [x] | [#1](https://github.com/qolyubmir24/kulinerdekat/pull/1) |
| M3-02 | `POST /analysis/run` + header `x-analysis-secret` | API §3.18 | Codex | [x] | [#2](https://github.com/qolyubmir24/kulinerdekat/pull/2) |
| M3-03 | `GET /grid` (GeoJSON + `thresholds`) | API §3.8 | Codex | [x] | [#3](https://github.com/qolyubmir24/kulinerdekat/pull/3) |
| M3-04 | `GET /hotspots`, `/hotspots/{id}`, `/stats/summary` | API §3.9–3.11 | qolyubmir24 | [x] | [#5](https://github.com/qolyubmir24/kulinerdekat/pull/5) |
| M3-05 | `scripts/label_clusters.ts` (reverse geocode nama kawasan) | ARCHITECTURE §5.2 | qolyubmir24 | [x] | [#6](https://github.com/qolyubmir24/kulinerdekat/pull/6) |
| M3-06 | `GridLayer` choropleth `YlOrRd` + tooltip per sel | DESIGN §5 | qolyubmir24 | [x] | [#7](https://github.com/qolyubmir24/kulinerdekat/pull/7) |
| M3-07 | `HotspotLayer` + `HotspotLegend` 5 kelas | DESIGN §4.6 | qolyubmir24 | [x] | [#8](https://github.com/qolyubmir24/kulinerdekat/pull/8) |
| M3-08 | Halaman `/hotspot` + `StatsStrip` + `ClusterPanel` | PRD F4, F9 | qolyubmir24 | [x] | [#9](https://github.com/qolyubmir24/kulinerdekat/pull/9) |
| M3-09 | `LayerToggle` (marker / grid / hotspot) + urutan render | DESIGN §4.5 | qolyubmir24 | [x] | [#10](https://github.com/qolyubmir24/kulinerdekat/pull/10) |
| M3-10 | GitHub Actions cron mingguan → `POST /analysis/run` | ARCHITECTURE §9 | qolyubmir24 | [x] | [#11](https://github.com/qolyubmir24/kulinerdekat/pull/11) |
| M3-11 | Halaman `/tentang` (metode, sumber data, atribusi) | PRD §12 | qolyubmir24 | [x] | [#12](https://github.com/qolyubmir24/kulinerdekat/pull/12) |

**Kriteria selesai M3:** analisis bisa dijalankan ulang & idempoten; hotspot/sepi tampil dengan legenda dan `computed_at`.

---

## 7. M4 — Akun

| ID | Task | Ref | Owner | Status | PR |
|---|---|---|---|---|---|
| M4-01 | Supabase Auth (browser + server client) & refresh sesi | TECH_STACK §3.4 | qolyubmir24 | [x] | [#13](https://github.com/qolyubmir24/kulinerdekat/pull/13) |
| M4-02 | Halaman `/masuk`, `/daftar`, `auth/callback` | PRD F6 | qolyubmir24 | [x] | [#14](https://github.com/qolyubmir24/kulinerdekat/pull/14) |
| M4-03 | `UserMenu` + logout | PRD F6 | qolyubmir24 | [x] | [#15](https://github.com/qolyubmir24/kulinerdekat/pull/15) |
| M4-04 | `GET|PATCH /profile` + halaman `/profil` | API §3.15–3.16 | qolyubmir24 | [x] | [#16](https://github.com/qolyubmir24/kulinerdekat/pull/16) |
| M4-05 | API favorit + tombol hati (optimistic UI) | PRD F7 | qolyubmir24 | [x] | [#17](https://github.com/qolyubmir24/kulinerdekat/pull/17) |
| M4-06 | Halaman `/favorit` (protected) | PRD F7 | qolyubmir24 | [x] | [#18](https://github.com/qolyubmir24/kulinerdekat/pull/18) |
| M4-07 | API ulasan + `ReviewForm` + `StarRating` | PRD F8 | qolyubmir24 | [x] | [#19](https://github.com/qolyubmir24/kulinerdekat/pull/19) |
| M4-08 | `ReviewList` + ringkasan rating + paginasi | API §3.4 | qolyubmir24 | [x] | [#20](https://github.com/qolyubmir24/kulinerdekat/pull/20) |
| M4-09 | Login gate + redirect `next` | PRD F6 | qolyubmir24 | [x] | [#21](https://github.com/qolyubmir24/kulinerdekat/pull/21) |
| M4-10 | Test integrasi trigger agregasi rating | DATABASE §4.5 | qolyubmir24 | [x] | [#22](https://github.com/qolyubmir24/kulinerdekat/pull/22) |

**Kriteria selesai M4:** F6–F8 lulus; rating POI berubah otomatis setelah ulasan.

---

## 8. M5 — Polish & Rilis

| ID | Task | Ref | Owner | Status | PR |
|---|---|---|---|---|---|
| M5-01 | Audit a11y (axe) + fallback daftar untuk peta | DESIGN §7 | auliacahaya | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-02 | Lighthouse perf & a11y ≥ 90, LCP < 2,5 s | PRD §8 | auliacahaya | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-03 | State offline, error boundary, toast | DESIGN §4.10 | auliacahaya | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-04 | Rate limit + header CSP | API §5, ARCHITECTURE §7 | qolyubmir24 | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-05 | E2E Playwright alur utama | AGENTS §11 | qolyubmir24 | [x] | [#26](https://github.com/qolyubmir24/kulinerdekat/pull/26) |
| M5-06 | Deploy Vercel + env produksi + `/health` monitor + konfigurasi dan uji manual workflow analisis produksi | ARCHITECTURE §9 | qolyubmir24 | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-07 | README + skrip demo + atribusi data | PRD §12 | auliacahaya | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-08 | Uji reproduksibilitas: reset → ingest → analyze → hasil sama | PRD F10 | qolyubmir24 | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-09 | Ekspor CSV hotspot untuk lampiran laporan | PRD §12 | qolyubmir24 | [x] | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) |
| M5-10 | Terapkan desain Warm & Fresh dan sederhanakan Terdekat | DESIGN §3, PRD F1–F3 | qolyubmir24 | [x] | [#23](https://github.com/qolyubmir24/kulinerdekat/pull/23) |

| M5-11 | Perbaiki umpan balik daftar, filter jam buka, dan validasi koordinat | API §3.1–3.2, PRD F3 dan F6 | qolyubmir24 | [x] | [#28](https://github.com/qolyubmir24/kulinerdekat/pull/28) |

**Kriteria selesai M5:** demo siap, deploy publik, dokumentasi lengkap, semua DoD terpenuhi.

---

## 9. Blocker


<!--
Format:
- **[M3-01]** Menunggu keputusan parameter DBSCAN dari dosen pembimbing. (sejak 2026-12-03)
-->

---

## 10. Log

| Tanggal | Ringkasan | PR |
|---|---|---|
| 2026-12-01 | 7 dokumen perencanaan + `.env.example` selesai | [6d18ece](https://github.com/qolyubmir24/kulinerdekat/commit/6d18ece) |
| 2026-12-01 | M0: scaffold Next.js 15/Tailwind 4, Supabase client, envelope HTTP, 9 migrasi + seed, CI. Formatter jarak diperbaiki (2 test gagal → 4 hijau). `lint`/`typecheck`/`test`/`build` hijau. | [857d670](https://github.com/qolyubmir24/kulinerdekat/commit/857d670) |
| 2026-12-02 | M0 tuntas: project Supabase cloud (Singapore) + 10 migrasi + seed; migrasi `m0_grants` menutup error `42501` (RLS tanpa GRANT); `types/database.ts` digenerate; smoke test `nearby_places`, `is_open_now`, filter kategori, dan penolakan RLS/`run_analysis` lulus. | [9c8bd69](https://github.com/qolyubmir24/kulinerdekat/commit/9c8bd69) |
| 2026-12-02 | M1-01..03: ingest Overture rilis 2026-11-18.0 via DuckDB (bbox + confidence + filter venue) → 8.070 POI, `lainnya` 0,09%, upsert idempoten; mapping kategori + pytest; CI job `scripts`. | [a2738e6](https://github.com/qolyubmir24/kulinerdekat/commit/a2738e6) |
| 2026-12-02 | M1-04..06: OSM Overpass 1.877 elemen → 1.560 POI baru (317 duplikat dilewati RPC `upsert_osm_places`, 30 m + pg_trgm > 0,6); normalisasi jam 307 baris; verifikasi: 0 POI di luar bbox, duplikat sisa 0%. | [c032d3e](https://github.com/qolyubmir24/kulinerdekat/commit/c032d3e) |
| 2026-12-02 | M2-01..05 + M2-11: peta Leaflet dinamis (CARTO), geolokasi + fallback, pin per kategori, daftar kartu dengan skeleton/empty/error, sinkronisasi marker ↔ kartu, `GET /places/nearby` + `nearby_places_count`, formatter teruji, smoke E2E desktop & 360 px. | [50b9279](https://github.com/qolyubmir24/kulinerdekat/commit/50b9279) |
| 2026-12-02 | M2-07/08/10: filter radius (debounce 300 ms) + kategori + `open_only` dengan state URL shareable, `GET /categories` (cache 1 jam), warna kategori DB diselaraskan dengan token DESIGN, 4 E2E lulus. | [489085d](https://github.com/qolyubmir24/kulinerdekat/commit/489085d) |
| 2026-12-02 | M2-06/09: RPC `search_places` (q + bbox, total window, sort relevance/rating/name) + `GET /places`, `GET /places/{id}` (jarak Haversine, `is_open_now`), halaman `/place/[id]` (jadwal mingguan, kontak, mini-map dinamis, tombol Rute, gerbang favorit), 404 global, unit + 3 E2E baru. | [d14eb36](https://github.com/qolyubmir24/kulinerdekat/commit/d14eb36) |
| 2026-12-02 | M3-01: migrasi dan `pnpm analyze` terverifikasi di Supabase. Dari 9.640 POI, analisis menghasilkan 264 sel hotspot, 1.217 sel sepi, dan 71 klaster DBSCAN (25 memenuhi ambang ≥ 20 POI). Dua run sukses menghasilkan data identik. Uji run gagal dan pembatasan izin RPC lulus. | [#1](https://github.com/qolyubmir24/kulinerdekat/pull/1) |
| 2026-12-02 | M3-02: endpoint analisis terproteksi dengan kuota tiga request per jam. Kontrak mengembalikan status akhir run. Smoke test lokal ke Supabase lulus untuk 403 tanpa secret dan 200 saat run sukses. | [#2](https://github.com/qolyubmir24/kulinerdekat/pull/2) |
| 2026-12-02 | M3-03: `GET /grid` menyajikan GeoJSON, filter bbox dan kelas, paginasi, dan ambang seluruh run. Migrasi terpasang di Supabase. Uji role `anon` dan smoke test 2.520 sel dalam dua halaman tanpa duplikasi lulus. | [#3](https://github.com/qolyubmir24/kulinerdekat/pull/3) |
| 2026-12-02 | M3-04: API daftar klaster, detail, dan statistik diuji dengan run sukses terbaru di Supabase. Ringkasan mencatat 25 klaster hotspot dengan luas gabungan 141,65 km². | [#5](https://github.com/qolyubmir24/kulinerdekat/pull/5) |
| 2026-12-02 | M3-05: qolyubmir24 mengambil alih penamaan klaster. Skrip memberi nama pada 25 hotspot di Supabase. Eksekusi ulang menemukan 0 kandidat tersisa dan tidak melakukan lookup baru. | [#6](https://github.com/qolyubmir24/kulinerdekat/pull/6) |
| 2026-12-02 | M3-06: tombol Kepadatan menampilkan grid Canvas dengan lima warna dan tooltip per sel. Uji pada 360 px, 1280 px, dan preview Chrome dengan data Supabase lulus. | [#7](https://github.com/qolyubmir24/kulinerdekat/pull/7) |
| 2026-12-02 | M3-07: peta menampilkan batas dan nama klaster DBSCAN serta legenda lima kelas dari ambang run analisis. Tooltip klaster dan grid lulus uji pada 360 px dan 1280 px. | [#8](https://github.com/qolyubmir24/kulinerdekat/pull/8) |
| 2026-12-02 | M3-08: halaman hotspot menampilkan statistik, rincian klaster, dan pencarian tempat dari centroid. Uji Playwright pada 360 px dan 1280 px serta preview Chrome dengan data Supabase lulus. | [#9](https://github.com/qolyubmir24/kulinerdekat/pull/9) |
| 2026-12-02 | M3-09: kontrol Marker, Kepadatan, dan Hotspot bisa dipakai bersamaan. Uji urutan layer dan interaksi pada 360 px, 1280 px, serta Chrome dengan data Supabase lulus. | [#10](https://github.com/qolyubmir24/kulinerdekat/pull/10) |
| 2026-12-02 | M3-10: workflow analisis Senin pukul 03.17 WIB dan pemicu manual dari `main` lulus actionlint dan uji respons tiruan. Konfigurasi dan uji produksi mengikuti M5-06. | [#11](https://github.com/qolyubmir24/kulinerdekat/pull/11) |
| 2026-12-02 | M3-11: halaman `/tentang` menjelaskan wilayah studi, metode grid dan DBSCAN, keterbatasan, dan atribusi. Lulus uji 360 px, 1280 px, dan preview Chrome. | [#12](https://github.com/qolyubmir24/kulinerdekat/pull/12) |
| 2026-12-02 | M4-01: client Supabase bertipe Database dan middleware refresh sesi. Uji dengan respons Auth tiruan memverifikasi rotasi cookie, penghapusan sesi tidak valid, dan cache privat. | [#13](https://github.com/qolyubmir24/kulinerdekat/pull/13) |
| 2026-12-02 | M4-02: form masuk, daftar, dan tautan email memakai callback PKCE atau token hash. Alur Auth diuji dengan respons tiruan. Konfigurasi pengiriman email hosted tercatat di README. | [#14](https://github.com/qolyubmir24/kulinerdekat/pull/14) |
| 2026-12-02 | M4-03: menu akun menampilkan nama profil terverifikasi dan mengakhiri sesi lokal melalui tombol Keluar. Unit test memeriksa mode tamu, profil, logout, dan kegagalan. | [#15](https://github.com/qolyubmir24/kulinerdekat/pull/15) |
| 2026-12-03 | M4-04: API dan halaman profil menampilkan jumlah ulasan dan favorit. Penyimpanan nama, pembaruan header, dan reload lulus uji pada 360 px dan 1280 px dengan backend tiruan. | [#16](https://github.com/qolyubmir24/kulinerdekat/pull/16) |
| 2026-12-03 | M4-05: GET, POST, dan DELETE favorit serta tombol hati pada kartu dan detail. Uji 360 px dan 1280 px memeriksa rollback, simpan, duplikat, dan hapus dengan backend tiruan. | [#17](https://github.com/qolyubmir24/kulinerdekat/pull/17) |
| 2026-12-03 | M4-06: daftar privat `/favorit` menampilkan favorit terbaru, paginasi, dan penghapusan optimistis. Uji tamu serta uji backend tiruan pada 360 px dan 1280 px lulus. | [#18](https://github.com/qolyubmir24/kulinerdekat/pull/18) |
| 2026-12-03 | M4-07 · API ulasan dan form rating untuk kirim, perbarui, dan hapus ulasan sendiri. Uji keyboard, kiriman ulang tanpa duplikat, perubahan ringkasan, dan hapus lulus pada 360 px dan 1280 px dengan backend tiruan. | [#19](https://github.com/qolyubmir24/kulinerdekat/pull/19) |
| 2026-12-03 | M4-08 · Daftar ulasan terbaru dan distribusi rating dengan paginasi 10 entri. Uji 360 px dan 1280 px dengan backend tiruan lulus, termasuk kirim/hapus, halaman kedaluwarsa, dan pemulihan saat gagal memuat. | [#20](https://github.com/qolyubmir24/kulinerdekat/pull/20) |
| 2026-12-03 | M4-09 · Gerbang sesi Favorit dan Profil, pengalihan ke tujuan lokal dengan query dan bagian ulasan, serta fallback peta. Alur kata sandi dan callback email lulus pada 360 px dan 1280 px dengan backend tiruan. | [#21](https://github.com/qolyubmir24/kulinerdekat/pull/21) |
| 2026-12-03 | M4-10 · Tes trigger agregasi dan RLS lulus dua kali di PostgreSQL 17 Supabase. Pembulatan, kiriman ganda, penolakan edit/hapus oleh akun lain, dan pengembalian agregat ke nol diverifikasi. Fixture dibatalkan. | [#22](https://github.com/qolyubmir24/kulinerdekat/pull/22) |
| 2026-12-03 | Dataset terverifikasi berisi 9.640 tempat aktif, 317 di antaranya memiliki jam buka. Dataset ini disetujui sebagai baseline rilis awal. | [v0.1.0](https://github.com/qolyubmir24/kulinerdekat/releases/tag/v0.1.0) |
| 2026-12-04 | M5-10 · Implementasi Warm & Fresh tersedia pada branch `feat/warm-fresh` untuk ditinjau. Landing, navigasi, radius otomatis, dan pencarian nama terhubung ke fitur asli. | — |
| 2026-12-04 | M5-10 · Landing memakai foto ilustrasi gudeg serta blok warna Warm & Fresh. Peta Eksplorasi menampilkan lingkaran berwarna berdasarkan kepadatan dan menyimpan pengaturan teknis di panel opsional. | — |
| 2026-12-04 | M5-10 · Header dan akses Terdekat, Eksplorasi, serta Tersimpan mengikuti sesi. Ajakan di landing tetap membawa pengguna ke tujuan semula setelah masuk. | — |
| 2026-12-04 | M5-10 · Tentang KulinerDekat pindah ke beranda. Metode dan sumber data dirujuk dari dokumentasi repo. | — |
| 2026-12-04 | M5-10 · Bagian Tentang serta tautannya dihapus dari beranda dan menu akun. URL lama mengarah langsung ke beranda. | — |
| 2026-12-04 | M5-10 · Revisi desain, alur masuk, dan footer selesai. Lint, typecheck, unit test, dan tes alur pengunjung lulus. | [#23](https://github.com/qolyubmir24/kulinerdekat/pull/23) |
| 2026-12-04 | M5-01..09 · Audit axe dan pilihan kawasan lewat keyboard lulus. Lighthouse beranda mobile 98/100 (LCP 1,40 s) dan desktop 100/100 (LCP 0,37 s); aksesibilitas 100 untuk keduanya. P95 endpoint Terdekat 99 ms dari 20 sampel. Semua 22 tes Playwright lulus. Kuota dan monitor aktif; 25 kawasan diekspor. Dua kali reset dan impor menghasilkan sidik jari identik untuk 9.640 POI, 2.520 sel dan 71 klaster. | [#25](https://github.com/qolyubmir24/kulinerdekat/pull/25) · [#26](https://github.com/qolyubmir24/kulinerdekat/pull/26) · [Reproduksi](https://github.com/qolyubmir24/kulinerdekat/actions/runs/47372393225) · [Monitor](https://github.com/qolyubmir24/kulinerdekat/actions/runs/47372387135) |
| 2026-12-05 | M5-11 · Perbaiki tiga temuan bug hunt. Tes regresi validasi koordinat, pendaftaran berulang, dan filter SQL sebelum paginasi lulus. | [#28](https://github.com/qolyubmir24/kulinerdekat/pull/28) |
