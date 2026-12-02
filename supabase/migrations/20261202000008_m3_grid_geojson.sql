create function public.grid_geojson(
  p_min_lng double precision,
  p_min_lat double precision,
  p_max_lng double precision,
  p_max_lat double precision,
  p_class text default null,
  p_limit integer default 1000,
  p_offset integer default 0
)
returns jsonb
language sql stable
set search_path = public, extensions, pg_temp
as $$
  with latest as (
    select id, params, finished_at
    from public.analysis_runs
    where id = public.latest_run_id()
  ), matched as (
    select g.cell_key, g.geom, g.poi_count, g.density_per_km2,
           g.class, g.dominant_category, g.cluster_id
    from public.grid_cells g
    join latest r on r.id = g.run_id
    where (p_class is null or g.class = p_class)
      and st_intersects(g.geom, st_makeenvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326))
  ), page as (
    select cell_key, geom, poi_count, density_per_km2, class, dominant_category, cluster_id
    from matched
    order by cell_key
    limit least(greatest(p_limit, 1), 2500)
    offset greatest(p_offset, 0)
  ), features as (
    select count(*) as returned,
           jsonb_agg(jsonb_build_object(
             'type', 'Feature',
             'id', cell_key,
             'geometry', st_asgeojson(st_forcepolygonccw(geom), 9, 0)::jsonb,
             'properties', jsonb_build_object(
               'poi_count', poi_count, 'density_per_km2', density_per_km2,
               'class', class, 'dominant_category', dominant_category, 'cluster_id', cluster_id
             )
           ) order by cell_key) as items
    from page
  )
  select jsonb_build_object(
    'data', jsonb_build_object('type', 'FeatureCollection', 'features', coalesce(f.items, '[]'::jsonb)),
    'meta', jsonb_build_object(
      'run_id', r.id,
      'computed_at', r.finished_at,
      'cell_size_m', coalesce(r.params->'cell_size_m', '500'::jsonb),
      -- Run sebelum M3-01 belum menyimpan ambang. Hitung dari seluruh run, termasuk sel kosong.
      'thresholds', coalesce(nullif(r.params->'thresholds', 'null'::jsonb), (
        select jsonb_build_object(
          'p10', coalesce(percentile_cont(0.10) within group (order by g.poi_count), 0),
          'p25', coalesce(percentile_cont(0.25) within group (order by g.poi_count), 0),
          'p75', coalesce(percentile_cont(0.75) within group (order by g.poi_count), 0),
          'p90', coalesce(percentile_cont(0.90) within group (order by g.poi_count), 0)
        )
        from public.grid_cells g where g.run_id = r.id
      )),
      'total', (select count(*) from matched),
      'returned', f.returned
    )
  )
  from latest r cross join features f;
$$;

revoke all on function public.grid_geojson(double precision, double precision, double precision, double precision, text, integer, integer) from public;
grant execute on function public.grid_geojson(double precision, double precision, double precision, double precision, text, integer, integer) to anon, authenticated;
