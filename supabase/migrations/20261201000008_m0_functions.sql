-- M0-10: fungsi & RPC (DATABASE.md §5) + hak eksekusi (§5.7)

-- 5.1 updated_at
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

-- 5.2 is_open_now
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
  v_dow   integer   := extract(isodow from v_local); -- 1 = Senin ... 7 = Minggu
  v_time  time      := v_local::time;
  v_rule  jsonb;
begin
  if p_hours is null or not (p_hours ? 'rules') then
    return null; -- tidak diketahui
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

-- 5.3 nearby_places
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
  id             uuid,
  name           text,
  category_slug  text,
  category_label text,
  address        text,
  lat            double precision,
  lng            double precision,
  distance_m     double precision,
  rating_avg     numeric,
  rating_count   integer,
  hours_raw      text,
  is_open_now    boolean,
  price_level    smallint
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

-- 5.4 run_analysis (grid + DBSCAN)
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
  v_bbox geometry; -- EPSG:32749 (meter)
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

  -- 1) Grid sel + jumlah POI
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

  -- 2) Kategori dominan per sel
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

  -- 3) Ambang persentil (P90 hotspot, P25 sepi)
  select percentile_cont(0.90) within group (order by poi_count),
         percentile_cont(0.25) within group (order by poi_count)
    into v_p90, v_p25
  from public.grid_cells
  where run_id = v_run;

  -- 4) Klasifikasi sel
  update public.grid_cells
  set class = case
                when poi_count >= greatest(coalesce(v_p90, 0), 3) then 'hotspot'
                when poi_count <= coalesce(v_p25, 0)             then 'quiet'
                else 'normal'
              end
  where run_id = v_run;

  -- 5) DBSCAN pada titik POI, lalu simpan klaster (convex hull)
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

  -- 5b) Kategori dominan tiap klaster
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

  -- 6) Tautkan sel grid ke klaster
  update public.grid_cells g
  set cluster_id = h.cluster_id
  from public.hotspot_clusters h
  where g.run_id = v_run
    and h.run_id = v_run
    and st_intersects(g.centroid::geometry, h.geom);

  -- 7) Tutup run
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

-- 5.5 latest_run_id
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

-- 5.6 stats_summary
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

-- 5.7 Hak eksekusi: cabut SECURITY DEFINER dari peran biasa, beri hanya service_role
revoke all on function public.run_analysis(integer, integer, integer) from public, anon, authenticated;
grant execute on function public.run_analysis(integer, integer, integer) to service_role;

-- RPC baca: boleh dipanggil klien
grant execute on function public.nearby_places(double precision, double precision, integer, text[], boolean, integer, integer)
  to anon, authenticated;
grant execute on function public.stats_summary() to anon, authenticated;
grant execute on function public.latest_run_id() to anon, authenticated;
grant execute on function public.is_open_now(jsonb, timestamptz, text) to anon, authenticated;
