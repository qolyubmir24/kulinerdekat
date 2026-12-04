-- Membaca daftar dan status favorit memerlukan grant, serta masih dibatasi RLS.
grant select on public.favorites to authenticated;
notify pgrst, 'reload schema';
