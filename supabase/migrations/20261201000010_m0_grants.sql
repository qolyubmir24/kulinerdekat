-- M0-11b: grants tabel (pelengkap RLS) — DATABASE.md §6
-- RLS membatasi BARIS; grant menentukan OPERASI yang boleh dicoba role.
-- Tanpa grant, PostgREST mengembalikan 42501 "permission denied for table".

-- Baca publik (selalu difilter policy)
grant select on public.categories, public.places, public.profiles,
  public.reviews, public.analysis_runs, public.grid_cells,
  public.hotspot_clusters
  to anon, authenticated;

-- Tulis milik sendiri (dibatasi policy di migrasi 000009)
grant insert, update, delete on public.reviews to authenticated;
grant insert, delete on public.favorites to authenticated;
grant update on public.profiles to authenticated;

-- Server (ingest/analisis): bypass RLS tetap butuh grant tabel
grant select, insert, update, delete on all tables in schema public to service_role;

-- Muat ulang cache izin PostgREST agar berlaku tanpa restart
notify pgrst, 'reload schema';
