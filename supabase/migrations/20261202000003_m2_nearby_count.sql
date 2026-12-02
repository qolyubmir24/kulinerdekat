-- M2-05: jumlah total hasil nearby untuk meta.total (API.md §3.1).
-- Dipisah dari nearby_places agar fungsi baca utama tidak berubah kontrak.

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

revoke all on function public.nearby_places_count(double precision, double precision, integer, text[], boolean)
  from public;
grant execute on function public.nearby_places_count(double precision, double precision, integer, text[], boolean)
  to anon, authenticated;

notify pgrst, 'reload schema';
