-- M0-08: tabel analisis spasial (DATABASE.md §4.6–4.8)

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
