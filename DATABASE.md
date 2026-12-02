# DATABASE — KulinerDekat

> **Versi:** 1.0.0
> **DBMS:** Supabase Postgres 15+ · **Ekstensi:** `postgis`, `pg_trgm`
> **Skema:** `public` · **Zona waktu:** `Asia/Jakarta`
> **Dokumen terkait:** [ARCHITECTURE.md](./ARCHITECTURE.md) · [API.md](./API.md) · [PRD.md](./PRD.md)

---

## 1. Konvensi

| Aturan | Nilai |
|---|---|
| Penamaan tabel | `snake_case`, plural (`places`, `grid_cells`) |
| Primary key | `uuid` (`gen_random_uuid()`), kecuali tabel referensi (`categories.slug`) |
| Timestamp | `timestamptz`, default `now()` |
| Koordinat | `lat`/`lng` (`double precision`, EPSG:4326) + `geom geography(Point,4326)` generated |
| Satuan jarak | meter (`geography`), luas km² |
| Enum | `text` + `check`, agar mudah ditambah tanpa migrasi tipe |
| Penghapusan | `on delete cascade` untuk data turunan; POI memakai `is_active` (soft delete) |
| RLS | **wajib aktif** di semua tabel; tulis data master hanya via `service_role` |

---

## 2. ERD

```mermaid
erDiagram
    categories ||--o{ places : "kategori"
    places ||--o{ reviews : "ulasan"
    places ||--o{ favorites : "difavoritkan"
    auth_users ||--o{ reviews : "menulis"
    auth_users ||--o{ favorites : "menyimpan"
    auth_users ||--|| profiles : "profil"

    analysis_runs ||--o{ grid_cells : "menghasilkan"
    analysis_runs ||--o{ hotspot_clusters : "menghasilkan"
    hotspot_clusters |o--o{ grid_cells : "menaungi"

    categories {
        text slug PK
        text label
        text icon
        text color
        int sort_order
    }

    places {
        uuid id PK
        text source
        text source_id
        text name
        text category_slug FK
        text address
        double lat
        double lng
        geography geom
        text phone
        text website
        text hours_raw
        jsonb hours
        smallint price_level
        numeric confidence
        numeric rating_avg
        int rating_count
        boolean is_active
    }

    profiles {
        uuid id PK
        text display_name
        text avatar_url
    }

    reviews {
        uuid id PK
        uuid place_id FK
        uuid user_id FK
        smallint rating
        text body
        timestamptz created_at
    }

    favorites {
        uuid user_id FK
        uuid place_id FK
        timestamptz created_at
    }

    analysis_runs {
        uuid id PK
        text method
        jsonb params
        text status
        timestamptz finished_at
    }

    grid_cells {
        uuid run_id FK
        text cell_key
        geometry geom
        int poi_count
        text class
        int cluster_id
    }

    hotspot_clusters {
        uuid run_id FK
        int cluster_id
        text label
        geometry geom
        int poi_count
        numeric density_per_km2
    }
```

---

## 3. Ekstensi & Tipe Dasar

```sql
create extension if not exists postgis;
create extension if not exists pg_trgm;
```

---

## 4. DDL

### 4.1 `categories`

```sql
create table public.categories (
  slug        text primary key,
  label       text not null,
  icon        text not null default 'utensils',
  color       text not null default '#F59E0B',
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now()
);

comment on table public.categories is 'Kategori kuliner hasil normalisasi taksonomi Overture/OSM';
```

Seed awal:

| slug | label | icon | color | sort |
|---|---|---|---|---|
| `restoran` | Restoran | `utensils` | `#F59E0B` | 1 |
| `kafe` | Kafe | `coffee` | `#14B8A6` | 2 |
| `cepat_saji` | Cepat Saji | `burger` | `#EF4444` | 3 |
| `warung` | Warung | `rice-bowl` | `#22C55E` | 4 |
| `toko_kue` | Toko Kue | `cake` | `#EC4899` | 5 |
| `food_court` | Food Court | `store` | `#8B5CF6` | 6 |
| `lainnya` | Lainnya | `ellipsis` | `#64748B` | 99 |

> Warna di atas identik dengan token `--color-cat-*` (DESIGN §2.1) dan dikembalikan `GET /categories`. Migrasi `20261202000004_m2_categories.sql` menyelaraskan data lama.

### 4.2 `places`

```sql
create table public.places (
  id             uuid primary key default gen_random_uuid(),
  source         text not null check (source in ('overture','osm','manual')),
  source_id      text not null,
  name           text not null check (char_length(name) between 1 and 200),
  category_slug  text not null references public.categories(slug),
  category_raw   text,
  address        text,
  lat            double precision not null check (lat between -90 and 90),
  lng            double precision not null check (lng between -180 and 180),
  geom           geography(Point,4326) generated always as (
                   st_setsrid(st_makepoint(lng, lat), 4326)::geography
                 ) stored,
  phone          text,
  website        text,
  thumbnail_url  text,           -- reserved; null pada MVP (sumber data tidak menyediakan foto)
  hours_raw      text,
  hours          jsonb,
  price_level    smallint check (price_level between 1 and 4),
  confidence     numeric(3,2) check (confidence between 0 and 1),
  rating_avg     numeric(2,1) not null default 0,
  rating_count   integer not null default 0,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint places_source_unique unique (source, source_id)
);

comment on column public.places.hours is
  'Jadwal ternormalisasi: {"rules":[{"days":[1,2,3,4,5],"open":"10:00","close":"22:00"}],"raw":"..."}';
comment on column public.places.geom is
  'Generated column; satu-satunya sumber kebenaran untuk query spasial';
```

**Index**

```sql
-- pencarian tetangga terdekat (KNN) & radius
create index places_geom_gix
  on public.places using gist (geom);

-- pencarian nama (ILIKE '%nasi%')
create index places_name_trgm_idx
  on public.places using gin (name gin_trgm_ops);

-- filter kategori pada POI aktif
create index places_category_partial_idx
  on public.places (category_slug)
  where is_active;

create index places_active_idx on public.places (is_active);
```

**Catatan performa**

- `geography` + GiST mendukung operator `<->` (KNN) dan `ST_DWithin(geom, origin, radius_m)` dalam meter tanpa konversi manual.
- Query nearby **wajib** memakai `ST_DWithin` agar index terpakai; jangan `ST_Distance(...) < r` di `WHERE`.
- `LIMIT 20` menjaga payload < 80 KB.

### 4.3 `profiles`

```sql
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
```

Trigger dibuat saat user baru mendaftar:

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

### 4.4 `favorites`

```sql
create table public.favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  place_id   uuid not null references public.places(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create index favorites_place_idx on public.favorites (place_id);
create index favorites_user_recent_idx on public.favorites (user_id, created_at desc);
```

### 4.5 `reviews`

```sql
create table public.reviews (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  rating     smallint not null check (rating between 1 and 5),
  body       text check (char_length(body) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_user_place unique (place_id, user_id)
);

create index reviews_place_recent_idx on public.reviews (place_id, created_at desc);
create index reviews_user_idx on public.reviews (user_id);
```

**Agregasi rating otomatis**

```sql
create or replace function public.refresh_place_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place uuid := coalesce(new.place_id, old.place_id);
begin
  update public.places p
  set rating_avg = coalesce(s.avg_rating, 0),
      rating_count = coalesce(s.total, 0),
      updated_at = now()
  from (
    select round(avg(rating)::numeric, 1) as avg_rating, count(*)::int as total
    from public.reviews
    where place_id = v_place
  ) s
  where p.id = v_place;

  return null;
end;
$$;

create trigger reviews_refresh_rating
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_place_rating();
```

### 4.6 `analysis_runs`

```sql
create table public.analysis_runs (
  id             uuid primary key default gen_random_uuid(),
  method         text not null default 'grid+dbscan',
  params         jsonb not null,
  status         text not null default 'running'
                 check (status in ('running','success','failed')),
  total_places   integer,
  hotspot_cells  integer,
  quiet_cells    integer,
  clusters       integer,
  error          text,
  started_at     timestamptz not null default now(),
  finished_at    timestamptz
);

create index analysis_runs_status_idx on public.analysis_runs (status, finished_at desc);
```

### 4.7 `grid_cells`

```sql
create table public.grid_cells (
  run_id            uuid not null references public.analysis_runs(id) on delete cascade,
  cell_key          text not null,
  geom              geometry(Polygon, 4326) not null,
  centroid          geography(Point, 4326) not null,
  poi_count         integer not null default 0,
  dominant_category text references public.categories(slug),
  density_per_km2   numeric(10,2) not null default 0,
  class             text not null default 'normal'
                    check (class in ('hotspot','normal','quiet')),
  cluster_id        integer,
  primary key (run_id, cell_key)
);

create index grid_cells_geom_gix on public.grid_cells using gist (geom);
create index grid_cells_run_class_idx on public.grid_cells (run_id, class);
create index grid_cells_run_cluster_idx on public.grid_cells (run_id, cluster_id);
```

### 4.8 `hotspot_clusters`

```sql
create table public.hotspot_clusters (
  run_id            uuid not null references public.analysis_runs(id) on delete cascade,
  cluster_id        integer not null,
  label             text,
  geom              geometry(MultiPolygon, 4326) not null,
  centroid          geography(Point, 4326) not null,
  poi_count         integer not null,
  area_km2          numeric(10,3) not null,
  density_per_km2   numeric(10,2) not null,
  dominant_category text references public.categories(slug),
  created_at        timestamptz not null default now(),
  primary key (run_id, cluster_id)
);

create index hotspot_clusters_geom_gix on public.hotspot_clusters using gist (geom);
```

### 4.9 `geocode_cache` (pendukung)

Menyimpan hasil reverse geocode Nominatim agar tidak melebihi batas 1 request/detik.

```sql
create table public.geocode_cache (
  cache_key  text primary key,          -- 'lat,lng' dibulatkan 4 desimal
  lat        double precision not null,
  lng        double precision not null,
  payload    jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create index geocode_cache_expires_idx on public.geocode_cache (expires_at);
```

### 4.10 `rate_limit_hits` (opsional)

Dipakai bila rate limit disimpan di Postgres (alternatif Upstash).

```sql
create table public.rate_limit_hits (
  id         bigserial primary key,
  bucket     text not null,             -- 'nearby:ip:1.2.3.4'
  hit_at     timestamptz not null default now()
);

create index rate_limit_hits_bucket_idx on public.rate_limit_hits (bucket, hit_at desc);
```

Bersihkan berkala: `delete from public.rate_limit_hits where hit_at < now() - interval '1 hour';`

---

## 5. Fungsi & RPC

### 5.1 `set_updated_at()`

```sql
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger places_set_updated_at
  before update on public.places
  for each row execute function public.set_updated_at();

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();
```

### 5.2 `is_open_now(hours jsonb, at timestamptz, tz text)`

```sql
create or replace function public.is_open_now(
  p_hours jsonb,
  p_at    timestamptz default now(),
  p_tz    text default 'Asia/Jakarta'
)
returns boolean
language plpgsql
stable
as $$
declare
  v_local timestamp := p_at at time zone p_tz;
  v_dow   integer   := extract(isodow from v_local);  -- 1 = Senin ... 7 = Minggu
  v_time  time      := v_local::time;
  v_rule  jsonb;
begin
  if p_hours is null or not (p_hours ? 'rules') then
    return null;                                      -- tidak diketahui
  end if;

  for v_rule in select jsonb_array_elements(p_hours->'rules') loop
    if v_dow::text = any (
         array(select jsonb_array_elements_text(v_rule->'days'))
       )
       and v_time >= (v_rule->>'open')::time
       and v_time <  (v_rule->>'close')::time
    then
      return true;
    end if;
  end loop;

  return false;
end;
$$;
```

> **Aturan ingest:** jam tutup yang melewati tengah malam (mis. `18:00-02:00`) dipecah menjadi dua rule: `18:00-23:59` (hari ini) dan `00:00-02:00` (hari berikutnya). Ini menghindari perbandingan waktu yang salah.

### 5.3 `nearby_places(...)`

```sql
create or replace function public.nearby_places(
  p_lat        double precision,
  p_lng        double precision,
  p_radius_m   integer default 1000,
  p_categories text[]  default null,
  p_open_only  boolean default false,
  p_limit      integer default 20,
  p_offset     integer default 0
)
returns table (
  id            uuid,
  name          text,
  category_slug text,
  category_label text,
  address       text,
  lat           double precision,
  lng           double precision,
  distance_m    double precision,
  rating_avg    numeric,
  rating_count  integer,
  hours_raw     text,
  is_open_now   boolean,
  price_level   smallint
)
language sql
stable
as $$
  with origin as (
    select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography as g
  )
  select p.id,
         p.name,
         p.category_slug,
         c.label,
         p.address,
         p.lat,
         p.lng,
         st_distance(p.geom, o.g) as distance_m,
         p.rating_avg,
         p.rating_count,
         p.hours_raw,
         public.is_open_now(p.hours) as is_open_now,
         p.price_level
  from public.places p
  join public.categories c on c.slug = p.category_slug
  cross join origin o
  where p.is_active
    and st_dwithin(p.geom, o.g, least(greatest(p_radius_m, 250), 5000))
    and (p_categories is null or p.category_slug = any (p_categories))
    and (not p_open_only or coalesce(public.is_open_now(p.hours), true))
  order by p.geom <-> o.g
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
$$;
```

### 5.3b `nearby_places_count(...)` — total untuk paginasi

`meta.total` di `GET /places/nearby` dihitung fungsi terpisah agar kontrak `nearby_places` tidak berubah. Filter sama tanpa `limit`/`offset`.

```sql
create or replace function public.nearby_places_count(
  p_lat        double precision,
  p_lng        double precision,
  p_radius_m   integer default 1000,
  p_categories text[]  default null,
  p_open_only  boolean default false
)
returns bigint
language sql
stable
as $$
  with origin as (
    select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography as g
  )
  select count(*)
  from public.places p
  cross join origin o
  where p.is_active
    and st_dwithin(p.geom, o.g, least(greatest(p_radius_m, 250), 5000))
    and (p_categories is null or p.category_slug = any (p_categories))
    and (not p_open_only or coalesce(public.is_open_now(p.hours), true));
$$;
```

### 5.3c `search_places(...)` — pencarian nama + bbox

Dipakai `GET /places` (API §3.2). `total_count` dihitung sebagai window function agar paginasi tidak perlu query hitung terpisah; `is_open_now` dan label kategori konsisten dengan `nearby_places`.

```sql
create or replace function public.search_places(
  p_q          text             default null,
  p_min_lng    double precision default null,
  p_min_lat    double precision default null,
  p_max_lng    double precision default null,
  p_max_lat    double precision default null,
  p_categories text[]           default null,
  p_sort       text             default 'relevance',
  p_limit      integer          default 20,
  p_offset     integer          default 0
)
returns table (
  id uuid, name text, category_slug text, category_label text,
  address text, lat double precision, lng double precision,
  rating_avg numeric, rating_count integer, hours_raw text,
  is_open_now boolean, price_level smallint, total_count bigint
)
language sql stable
as $$
  select p.id, p.name, p.category_slug, c.label as category_label,
         p.address, p.lat, p.lng, p.rating_avg, p.rating_count, p.hours_raw,
         public.is_open_now(p.hours) as is_open_now, p.price_level,
         count(*) over() as total_count
  from public.places p
  join public.categories c on c.slug = p.category_slug
  where p.is_active
    and (p_q is null or p.name ilike '%' || p_q || '%')
    and (
      p_min_lng is null or p_min_lat is null
      or p_max_lng is null or p_max_lat is null
      or (p.lng between p_min_lng and p_max_lng
          and p.lat between p_min_lat and p_max_lat)
    )
    and (p_categories is null or p.category_slug = any (p_categories))
  order by
    case when p_sort = 'name' then lower(p.name) end asc,
    case when p_sort = 'relevance' and p_q is not null
      then similarity(p.name, p_q) end desc nulls last,
    case when p_sort = 'relevance' then p.rating_avg end desc nulls last,
    case when p_sort = 'relevance' then p.rating_count end desc,
    case when p_sort = 'rating' then p.rating_avg end desc nulls last,
    case when p_sort = 'rating' then p.rating_count end desc,
    lower(p.name) asc, p.id asc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
$$;
```

> `bbox` memakai perbandingan `lng`/`lat` biasa (bukan `ST_DWithin`) karena mencari persegi peta, bukan radius. Index trigram pada `places.name` tetap dipakai untuk `ILIKE`.

### 5.4 `run_analysis(...)` — grid + DBSCAN

Menghitung ulang seluruh analisis dan menyimpannya sebagai satu *run*. Idempoten: setiap pemanggilan membuat `analysis_runs` baru.

```sql
create or replace function public.run_analysis(
  p_cell_size integer default 500,
  p_eps_m     integer default 300,
  p_minpoints integer default 8
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_run  uuid;
  v_bbox geometry;         -- EPSG:32749 (meter)
  v_p90  numeric;
  v_p25  numeric;
begin
  insert into public.analysis_runs (method, params, status)
  values (
    'grid+dbscan',
    jsonb_build_object(
      'cell_size_m', p_cell_size,
      'eps_m', p_eps_m,
      'minpoints', p_minpoints,
      'bbox', '110.30,-7.90,110.50,-7.65',
      'srid_analysis', 32749
    ),
    'running'
  )
  returning id into v_run;

  v_bbox := st_transform(
              st_makeenvelope(110.30, -7.90, 110.50, -7.65, 4326),
              32749
            );

  ------------------------------------------------------------------
  -- 1) Grid sel + jumlah POI
  ------------------------------------------------------------------
  insert into public.grid_cells
    (run_id, cell_key, geom, centroid, poi_count, density_per_km2)
  select v_run,
         format('%s_%s', st_xmin(c.geom)::bigint, st_ymin(c.geom)::bigint),
         st_transform(c.geom, 4326),
         st_transform(st_centroid(c.geom), 4326)::geography,
         coalesce(s.cnt, 0),
         round(coalesce(s.cnt, 0) / ((p_cell_size::numeric ^ 2) / 1000000.0), 2)
  from (
    select st_setsrid(
             st_makeenvelope(x, y, x + p_cell_size, y + p_cell_size, 32749),
             32749
           ) as geom
    from generate_series(st_xmin(v_bbox)::int, st_xmax(v_bbox)::int, p_cell_size) as x,
         generate_series(st_ymin(v_bbox)::int, st_ymax(v_bbox)::int, p_cell_size) as y
  ) c
  left join lateral (
    select count(*)::int as cnt
    from public.places p
    where p.is_active
      and st_transform(p.geom::geometry, 32749) && c.geom
      and st_intersects(st_transform(p.geom::geometry, 32749), c.geom)
  ) s on true;

  ------------------------------------------------------------------
  -- 2) Kategori dominan per sel
  ------------------------------------------------------------------
  update public.grid_cells g
  set dominant_category = d.slug
  from (
    select gc.run_id, gc.cell_key,
           (
             select p.category_slug
             from public.places p
             where p.is_active
               and st_intersects(
                     st_transform(p.geom::geometry, 32749),
                     st_transform(gc.geom, 32749)
                   )
             group by p.category_slug
             order by count(*) desc, p.category_slug
             limit 1
           ) as slug
    from public.grid_cells gc
    where gc.run_id = v_run
      and gc.poi_count > 0
  ) d
  where g.run_id = d.run_id
    and g.cell_key = d.cell_key
    and d.slug is not null;

  ------------------------------------------------------------------
  -- 3) Ambang persentil (P90 hotspot, P25 sepi)
  ------------------------------------------------------------------
  select percentile_cont(0.90) within group (order by poi_count),
         percentile_cont(0.25) within group (order by poi_count)
    into v_p90, v_p25
  from public.grid_cells
  where run_id = v_run;

  ------------------------------------------------------------------
  -- 4) Klasifikasi sel
  ------------------------------------------------------------------
  update public.grid_cells
  set class = case
                when poi_count >= greatest(coalesce(v_p90, 0), 3) then 'hotspot'
                when poi_count <= coalesce(v_p25, 0)             then 'quiet'
                else 'normal'
              end
  where run_id = v_run;

  ------------------------------------------------------------------
  -- 5) DBSCAN pada titik POI, lalu simpan klaster (convex hull)
  ------------------------------------------------------------------
  with pts as (
    select p.id,
           st_transform(p.geom::geometry, 32749) as g
    from public.places p
    where p.is_active
      and st_transform(p.geom::geometry, 32749) && v_bbox
  ),
  clustered as (
    select id,
           st_clusterdbscan(g, eps => p_eps_m, minpoints => p_minpoints) as cid
    from pts
  )
  insert into public.hotspot_clusters
    (run_id, cluster_id, geom, centroid, poi_count,
     area_km2, density_per_km2)
  select v_run,
         c.cid,
         st_multi(st_transform(st_convexhull(st_collect(pt.g)), 4326)),
         st_transform(st_centroid(st_collect(pt.g)), 4326)::geography,
         count(*)::int,
         round(st_area(st_convexhull(st_collect(pt.g))) / 1000000.0, 3),
         round(
           count(*) / nullif(st_area(st_convexhull(st_collect(pt.g))) / 1000000.0, 0),
           2
         )
  from clustered c
  join pts pt on pt.id = c.id
  where c.cid is not null
  group by c.cid;

  ------------------------------------------------------------------
  -- 5b) Kategori dominan tiap klaster
  ------------------------------------------------------------------
  update public.hotspot_clusters h
  set dominant_category = (
    select p.category_slug
    from public.places p
    where p.is_active
      and st_intersects(h.geom, p.geom::geometry)
    group by p.category_slug
    order by count(*) desc, p.category_slug
    limit 1
  )
  where h.run_id = v_run;

  ------------------------------------------------------------------
  -- 6) Tautkan sel grid ke klaster
  ------------------------------------------------------------------
  update public.grid_cells g
  set cluster_id = h.cluster_id
  from public.hotspot_clusters h
  where g.run_id = v_run
    and h.run_id = v_run
    and st_intersects(g.centroid::geometry, h.geom);

  ------------------------------------------------------------------
  -- 7) Tutup run
  ------------------------------------------------------------------
  update public.analysis_runs r
  set status = 'success',
      finished_at = now(),
      total_places = (select count(*) from public.places where is_active),
      hotspot_cells = (select count(*) from public.grid_cells
                       where run_id = v_run and class = 'hotspot'),
      quiet_cells   = (select count(*) from public.grid_cells
                       where run_id = v_run and class = 'quiet'),
      clusters      = (select count(*) from public.hotspot_clusters
                       where run_id = v_run)
  where r.id = v_run;

  return v_run;

exception when others then
  -- Jangan `raise`: statement yang gagal akan me-rollback update status ini,
  -- sehingga run "hilang" tanpa jejak. Cukup tandai gagal lalu kembalikan run_id.
  update public.analysis_runs
  set status = 'failed', error = sqlerrm, finished_at = now()
  where id = v_run;
  return v_run;
end;
$$;
```

> **Perilaku kegagalan:** seluruh insert parsial di dalam fungsi di-*rollback* ke awal blok (transaksi implicit), tetapi baris `analysis_runs` dengan `status = 'failed'` tetap tersimpan. Pemanggil memeriksa status lewat `GET /health` atau tabel `analysis_runs`.

### 5.5 `latest_run_id()`

```sql
create or replace function public.latest_run_id()
returns uuid
language sql stable
as $$
  select id
  from public.analysis_runs
  where status = 'success'
  order by finished_at desc nulls last
  limit 1;
$$;
```

### 5.6 `stats_summary()`

```sql
create or replace function public.stats_summary()
returns table (
  total_places  integer,
  hotspot_cells integer,
  quiet_cells   integer,
  clusters      integer,
  area_km2      numeric,
  computed_at   timestamptz
)
language sql stable
as $$
  with run as (select public.latest_run_id() as id)
  select (select count(*) from public.places where is_active)::int,
         (select count(*) from public.grid_cells g, run
           where g.run_id = run.id and g.class = 'hotspot')::int,
         (select count(*) from public.grid_cells g, run
           where g.run_id = run.id and g.class = 'quiet')::int,
         (select count(*) from public.hotspot_clusters h, run
           where h.run_id = run.id)::int,
         (select round(sum(area_km2), 2) from public.hotspot_clusters h, run
           where h.run_id = run.id),
         (select finished_at from public.analysis_runs a, run where a.id = run.id);
$$;
```

### 5.6b `categories_with_counts()`

Daftar kategori + jumlah POI aktif, dipakai `GET /categories` (API §3.7).

```sql
create or replace function public.categories_with_counts()
returns table (
  slug text, label text, icon text, color text,
  sort_order smallint, place_count bigint
)
language sql stable
as $$
  select c.slug, c.label, c.icon, c.color, c.sort_order, count(p.id)
  from public.categories c
  left join public.places p
    on p.category_slug = c.slug and p.is_active
  group by c.slug, c.label, c.icon, c.color, c.sort_order
  order by c.sort_order;
$$;
```

### 5.7 Hak Eksekusi (Grants)

Fungsi `SECURITY DEFINER` **wajib** dicabut dari `anon`/`authenticated`, karena fungsi tersebut menulis ke tabel dengan hak pemilik (melewati RLS).

```sql
revoke all on function public.run_analysis(integer, integer, integer) from public, anon, authenticated;
grant execute on function public.run_analysis(integer, integer, integer) to service_role;

-- RPC baca: boleh dipanggil klien
grant execute on function public.nearby_places(double precision, double precision, integer, text[], boolean, integer, integer)
  to anon, authenticated;
grant execute on function public.nearby_places_count(double precision, double precision, integer, text[], boolean)
  to anon, authenticated;
grant execute on function public.search_places(text, double precision, double precision, double precision, double precision, text[], text, integer, integer)
  to anon, authenticated;
grant execute on function public.categories_with_counts() to anon, authenticated;
grant execute on function public.stats_summary() to anon, authenticated;
grant execute on function public.latest_run_id() to anon, authenticated;
grant execute on function public.is_open_now(jsonb, timestamptz, text) to anon, authenticated;

-- Tabel bantu: hanya service_role
alter table public.geocode_cache  enable row level security;
alter table public.rate_limit_hits enable row level security;
```

> Supabase memberikan `execute` ke `anon`/`authenticated` secara default untuk fungsi di skema `public`. Karena itu `revoke` di atas bukan opsional — ini yang mencegah pengguna biasa menjalankan analisis berat atau menimpa data.

---

## 6. RLS (Row Level Security)

```sql
alter table public.categories       enable row level security;
alter table public.places           enable row level security;
alter table public.profiles         enable row level security;
alter table public.favorites        enable row level security;
alter table public.reviews          enable row level security;
alter table public.analysis_runs    enable row level security;
alter table public.grid_cells       enable row level security;
alter table public.hotspot_clusters enable row level security;
alter table public.geocode_cache    enable row level security;
alter table public.rate_limit_hits  enable row level security;

-- Baca publik
create policy categories_read on public.categories
  for select using (true);

create policy places_read on public.places
  for select using (is_active);

create policy analysis_runs_read on public.analysis_runs
  for select using (status = 'success');

create policy grid_cells_read on public.grid_cells
  for select using (true);

create policy hotspot_clusters_read on public.hotspot_clusters
  for select using (true);

create policy profiles_read on public.profiles
  for select using (true);

-- Profil: hanya pemilik
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- Favorit: hanya pemilik
create policy favorites_read_own on public.favorites
  for select to authenticated using (auth.uid() = user_id);

create policy favorites_insert_own on public.favorites
  for insert to authenticated with check (auth.uid() = user_id);

create policy favorites_delete_own on public.favorites
  for delete to authenticated using (auth.uid() = user_id);

-- Ulasan: baca semua, tulis milik sendiri
create policy reviews_read on public.reviews
  for select using (true);

create policy reviews_insert_own on public.reviews
  for insert to authenticated with check (auth.uid() = user_id);

create policy reviews_update_own on public.reviews
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy reviews_delete_own on public.reviews
  for delete to authenticated using (auth.uid() = user_id);
```

> Tidak ada policy `insert/update/delete` untuk `places`, `grid_cells`, `hotspot_clusters`, `analysis_runs`, dan `categories`. Artinya hanya `service_role` (bypass RLS) yang bisa menulis — dipakai oleh skrip ingestion & analisis.
>
> `geocode_cache` dan `rate_limit_hits` hanya dapat diakses `service_role` (tanpa policy untuk `anon`/`authenticated`).

### 6.1 Grants tabel

RLS membatasi **baris**; `GRANT` menentukan **operasi** yang boleh dicoba sebuah role. Keduanya wajib ada — tanpa grant, PostgREST membalas `42501 permission denied for table`.

```sql
-- Baca publik (difilter policy)
grant select on public.categories, public.places, public.profiles,
  public.reviews, public.analysis_runs, public.grid_cells,
  public.hotspot_clusters
  to anon, authenticated;

-- Tulis milik sendiri (dibatasi policy)
grant insert, update, delete on public.reviews to authenticated;
grant insert, delete on public.favorites to authenticated;
grant update on public.profiles to authenticated;

-- Server (ingest/analisis): bypass RLS tetap butuh grant tabel
grant select, insert, update, delete on all tables in schema public to service_role;

notify pgrst, 'reload schema';
```

---

## 7. Alur Ingestion

### 7.1 Overture Maps → `places`

```
S3 Parquet (release theme=places/type=place)
        │  DuckDB httpfs + bbox + confidence >= 0.5
        │  + status operasional + filter venue makanan
        ▼
   hasil query (streaming, tanpa tabel staging di DB)
        │  normalisasi: nama, kategori (mapping §7.2), alamat, telepon, website
        ▼
   places  (upsert on (source, source_id) via PostgREST service_role)
```

Rilis dikunci: **`2026-11-18.0`**. Sejak rilis 2026, Overture menghapus kolom
`categories` dan menggantinya dengan `taxonomy.primary` (fallback:
`basic_category`), sehingga contoh query lama tidak lagi valid.

```sql
INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;
SET s3_region = 'us-west-2';

SELECT
  id                                         AS source_id,
  substr(trim(names.primary), 1, 200)        AS name,
  nullif(lower(coalesce(
    nullif(taxonomy.primary, ''), nullif(basic_category, '')
  )), '')                                    AS category_raw,
  nullif(trim(coalesce(addresses[1].freeform, '')), '') AS address,
  ST_X(geometry)                             AS lng,
  ST_Y(geometry)                             AS lat,
  confidence,
  nullif(trim(coalesce(phones[1], '')), '')   AS phone,
  nullif(trim(coalesce(websites[1], '')), '') AS website
FROM read_parquet(
  's3://overturemaps-us-west-2/release/2026-11-18.0/theme=places/type=place/*.parquet'
)
WHERE bbox.xmin > 110.30 AND bbox.xmax < 110.50
  AND bbox.ymin > -7.90  AND bbox.ymax < -7.65
  AND confidence >= 0.5
  AND trim(names.primary) <> ''
  AND coalesce(operating_status, 'open') NOT IN
      ('closed', 'temporarily_closed', 'permanently_closed')
  -- hanya venue makanan/minuman
  AND (
    list_contains(taxonomy.hierarchy, 'food_and_drink')
    OR regexp_matches(
      lower(coalesce(taxonomy.primary, basic_category, '')),
      'restaurant|cafe|coffee|bakery|dessert|ice_cream|juice|tea_room|food'
    )
  )
  -- bukan toko/distributor bahan makanan, katering, tur, atau venue alkohol
  AND lower(coalesce(taxonomy.primary, basic_category, '')) NOT IN (
    'health_food_store', 'food_beverage_distributor', 'food_and_beverage_store',
    'food_tour', 'food_delivery_service', 'food_service', 'specialty_foods_store',
    'bar', 'lounge', 'pub', 'beer_garden', 'beer_bar', 'winery', 'brewery',
    'distillery', 'speakeasy', 'alcoholic_beverage_venue'
  )
ORDER BY id;
```

Implementasi: `python -m scripts.ingest_overture` (`pnpm data:overture`).

- Filter bbox + confidence memakai statistik Parquet sehingga hanya row-group
  relevan yang diunduh (≈ 16 detik untuk 11 GB dataset global).
- Upsert memakai PostgREST (`POST /rest/v1/places?on_conflict=source,source_id`,
  header `Prefer: resolution=merge-duplicates`) dengan `SUPABASE_SERVICE_ROLE_KEY`;
  `updated_at` diisi skrip. Tidak perlu `DATABASE_URL`.
- Idempoten: menjalankan ulang tidak menambah baris (`source_id` unik).

Hasil snapshot `2026-11-18.0` (2 Des 2026):

| Metrik | Nilai |
|---|---|
| POI ter-ingest (`source='overture'`) | 8.070 |
| `category_slug='lainnya'` | 0,09% (target < 5%) |
| Punya alamat | 93,7% |
| Punya telepon | 79,5% |
| Punya website | 24,1% |
| Punya jam buka | 0% (menunggu OSM, §7.3) |

### 7.2 Pemetaan kategori (`category_raw` → `category_slug`)

Sumber `category_raw`: `taxonomy.primary` Overture (fallback `basic_category`),
di-lowercase. Aturan dievaluasi berurutan; **pertama menang**:

| Urutan | Pola `category_raw` (substring, case-insensitive) | slug |
|---|---|---|
| 1 | `coffee`, `cafe`, `tea_room`, `juice`, `smoothie`, `bubble_tea` | `kafe` |
| 2 | `fast_food`, `burger`, `pizza`, `fried_chicken`, `sandwich` | `cepat_saji` |
| 3 | `bakery`, `cake`, `dessert`, `ice_cream`, `donut`, `cupcake`, `gelato`, `frozen_yogurt`, `chocolat`, `candy` | `toko_kue` |
| 4 | `food_court`, `food_hall` | `food_court` |
| 5 | `warung`, `food_stall`, `street_food`, `food_truck` | `warung` |
| 6 | `restaurant`, `eatery`, `diner`, `steakhouse`, `delicatessen`, `salad_bar`, `food_and_drink` | `restoran` |
| 7 | selain itu / kosong | `lainnya` |

Urutan evaluasi penting: `cepat_saji` dan `kafe` dicek sebelum `restoran`
(karena banyak kategori gabungan seperti `cafe_restaurant` atau
`fast_food_restaurant`); `toko_kue` juga dicek sebelum `restoran`.

Implementasi: `scripts/lib/categories.py::map_category`, diuji di
`tests/unit/test_categories.py` (`pnpm test:py`).


### 7.3 Normalisasi jam buka

Sumber jam buka saat ini hanya tag `opening_hours` OSM (Overture tidak menyediakannya).

1. Simpan teks asli di `hours_raw` (diisi oleh ingest OSM).
2. Normalisasi dengan library `opening_hours` (npm 3.x) di
   `scripts/normalize_hours.ts` (`pnpm data:hours`); zona waktu proses dipaksa
   `Asia/Jakarta` agar hasil sama di mesin/CI mana pun.
3. Hasil → `hours = {"rules":[{"days":[1..7],"open":"HH:MM","close":"HH:MM"}],"raw":"<teks asli>"}`.
4. Interval yang melewati tengah malam (mis. `18:00-02:00`) dipecah menjadi dua
   rule: `18:00-23:59` (hari ini) dan `00:00-02:00` (hari berikutnya). `days`
   selalu ISO weekday saat interval **mulai**.
5. Aturan libur `PH`/`SH` dibuang karena library tidak memuat kalender libur
   Indonesia; selektor `PH` di dalam daftar hari (mis. `Mo-Su,PH 07:00-22:00`)
   dihapus agar jadwal rutin tetap tersimpan.
6. Jika parsing gagal → `hours = null` (UI menampilkan "Jam buka tidak tersedia";
   unknown ≠ tutup).
7. Update massal lewat RPC `update_places_hours(jsonb)` (`service_role`), bukan
   PATCH per baris.

Snapshot 2 Des 2026: 318 baris punya `hours_raw`; **307 berhasil dinormalisasi**
(96,5%), 1 gagal (`12 hours`), 10 baris seed sudah terisi lebih dulu.

### 7.4 OSM Overpass (pelengkap)

```overpass
[out:json][timeout:180];
(
  node["amenity"~"^(cafe|fast_food|food_court|ice_cream|restaurant)$"](-7.90,110.30,-7.65,110.50);
  way["amenity"~"^(cafe|fast_food|food_court|ice_cream|restaurant)$"](-7.90,110.30,-7.65,110.50);
  relation["amenity"~"^(cafe|fast_food|food_court|ice_cream|restaurant)$"](-7.90,110.30,-7.65,110.50);
  node["shop"~"^(bakery|confectionery|pastry)$"](-7.90,110.30,-7.65,110.50);
  way["shop"~"^(bakery|confectionery|pastry)$"](-7.90,110.30,-7.65,110.50);
  relation["shop"~"^(bakery|confectionery|pastry)$"](-7.90,110.30,-7.65,110.50);
);
out center tags;
```

Implementasi: `scripts/ingest_osm.py` (`pnpm data:osm`). Dipetakan ke
`source='osm'`, `source_id` = `"node/<id>"`, `"way/<id>"`, atau
`"relation/<id>"`. Nama kosong, kategori di luar daftar, atau tanpa koordinat
dilewati. `phone`/`website` diambil dari tag utama atau `contact:*`;
`hours_raw` dari `opening_hours`.

Dedupe dilakukan **di database** oleh RPC `upsert_osm_places(jsonb)` sebelum
insert: POI lain (bukan baris OSM itu sendiri) dalam **30 m** dengan
`similarity(lower(name)) > 0.6` dilewati. RPC hanya dapat dipanggil
`service_role`.

Snapshot 2 Des 2026: 1.877 elemen → **1.560 POI baru**, 317 duplikat dilewati;
20,4% POI OSM punya jam buka. Duplikat lintas sumber yang tersisa: **0**
(aturan 30 m, pg_trgm > 0.6).

---

## 8. Estimasi Kapasitas

| Tabel | Baris (estimasi) | Ukuran |
|---|---|---|
| `places` | 25.000 | ± 8 MB + index ± 6 MB |
| `grid_cells` | 2.400 / run | ± 2 MB / run |
| `hotspot_clusters` | 30–120 / run | < 1 MB / run |
| `reviews` | 1.000 | < 1 MB |
| `favorites` | 1.000 | < 1 MB |
| `geocode_cache` | < 2.000 | < 2 MB |
| `rate_limit_hits` | < 10.000 (dibersihkan per jam) | < 1 MB |

**Retensi:** simpan maksimal **5 run analisis terakhir**; hapus run lama via job terjadwal:

```sql
delete from public.analysis_runs
where id not in (
  select id from public.analysis_runs
  order by started_at desc
  limit 5
);
```

---

## 9. Backup & Migrasi

- Migrasi disimpan di `supabase/migrations/YYYYMMDDHHMMSS_nama.sql`, dibuat dengan `supabase migration new`.
- Seed pengembangan di `supabase/seed.sql` (kategori + 10 POI contoh, bukan data produksi).
- Backup: Supabase free tier menyediakan backup harian 7 hari; ekspor manual `pg_dump` sebelum `run_analysis` besar.
- Semua perubahan skema harus lewat migrasi — **tidak ada** DDL manual lewat dashboard pada branch `main`.

---

## 10. Verifikasi Kualitas Data

```sql
-- POI tanpa kategori valid
select count(*) from public.places
where category_slug = 'lainnya';

-- POI di luar bbox studi
select count(*) from public.places
where not st_within(geom::geometry, st_makeenvelope(110.30,-7.90,110.50,-7.65,4326));

-- duplikat nama + jarak < 30 m
select a.id, b.id, a.name, b.name, st_distance(a.geom, b.geom) as d
from public.places a
join public.places b
  on a.id < b.id
 and st_dwithin(a.geom, b.geom, 30)
 and similarity(a.name, b.name) > 0.6
order by d;
```

Target: kategori `lainnya` < 5%, tidak ada POI di luar bbox, duplikat < 1%.
