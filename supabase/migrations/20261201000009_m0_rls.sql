-- M0-11: RLS + policy semua tabel (DATABASE.md §6)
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

-- Tidak ada policy insert/update/delete untuk places, grid_cells,
-- hotspot_clusters, analysis_runs, categories, geocode_cache, rate_limit_hits
-- -> hanya service_role (bypass RLS) yang bisa menulis.
