-- M0-09: tabel pendukung geocode_cache + rate_limit_hits (DATABASE.md §4.9–4.10)

create table public.geocode_cache (
  cache_key  text primary key, -- 'lat,lng' dibulatkan 4 desimal
  lat        double precision not null,
  lng        double precision not null,
  payload    jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

create index geocode_cache_expires_idx on public.geocode_cache (expires_at);

create table public.rate_limit_hits (
  id         bigserial primary key,
  bucket     text not null, -- 'nearby:ip:1.2.3.4'
  hit_at     timestamptz not null default now()
);

create index rate_limit_hits_bucket_idx on public.rate_limit_hits (bucket, hit_at desc);

-- Bersihkan secara berkala (diserukan di cron/janitor, DATABASE.md §4.10)
-- delete from public.rate_limit_hits where hit_at < now() - interval '1 hour';
