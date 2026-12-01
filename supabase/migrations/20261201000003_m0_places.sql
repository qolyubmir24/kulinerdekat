-- M0-05: tabel places + index GiST & trigram (DATABASE.md §4.2)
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
  -- kolom generated: satu-satunya sumber kebenaran query spasial
  geom           geography(Point,4326) generated always as (
                   st_setsrid(st_makepoint(lng, lat), 4326)::geography
                 ) stored,
  phone          text,
  website        text,
  thumbnail_url  text, -- reserved; null pada MVP (sumber data tidak menyediakan foto)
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
