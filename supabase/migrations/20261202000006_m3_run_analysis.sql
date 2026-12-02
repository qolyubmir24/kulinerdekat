-- M3-01: kepadatan convex hull yang sangat kecil dapat melebihi numeric(10,2).
alter table public.hotspot_clusters alter column density_per_km2 type numeric;

create or replace function public.run_analysis(
  p_cell_size integer default 500,
  p_eps_m integer default 300,
  p_minpoints integer default 8
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_run uuid;
  v_bbox geometry := st_makeenvelope(110.30, -7.90, 110.50, -7.65, 4326);
  v_extent geometry;
begin
  insert into public.analysis_runs (params, started_at)
  values (
    jsonb_build_object(
      'cell_size_m', p_cell_size, 'eps_m', p_eps_m, 'minpoints', p_minpoints,
      'bbox', '110.30,-7.90,110.50,-7.65', 'srid_analysis', 32749
    ),
    clock_timestamp()
  )
  returning id into v_run;

  -- Simpan baris run di luar subtransaksi agar kegagalan tetap tercatat.
  begin
    if p_cell_size is null or p_cell_size <= 0 or p_eps_m is null or p_eps_m <= 0
      or p_minpoints is null or p_minpoints <= 0 then
      raise exception 'cell_size_m, eps_m, dan minpoints harus berupa bilangan bulat positif';
    end if;

    -- Densifikasi sisi bbox sebelum proyeksi agar batas utara/selatan yang melengkung tercakup.
    v_extent := st_transform(st_segmentize(v_bbox, 0.01), 32749);

    -- Grid dan DBSCAN memakai snapshot POI yang sama, meski ingestion berjalan bersamaan.
    with points as materialized (
      select p.source, p.source_id, p.category_slug, st_transform(p.geom::geometry, 32749) as geom
      from public.places p
      where p.is_active
        and p.lng between st_xmin(v_bbox) and st_xmax(v_bbox)
        and p.lat between st_ymin(v_bbox) and st_ymax(v_bbox)
    ), cell_counts as (
      -- Interval setengah terbuka memberikan tepat satu sel untuk titik di tepi.
      select floor(st_x(geom) / p_cell_size)::integer as cell_x,
             floor(st_y(geom) / p_cell_size)::integer as cell_y,
             category_slug,
             count(*) as category_count
      from points
      group by 1, 2, 3
    ), cell_totals as (
      select distinct on (cell_x, cell_y) cell_x, cell_y, category_slug,
             sum(category_count) over (partition by cell_x, cell_y)::integer as poi_count
      from cell_counts
      order by cell_x, cell_y, category_count desc, category_slug
    ), cells as (
      select x::bigint * p_cell_size as west, y::bigint * p_cell_size as south,
             t.category_slug, coalesce(t.poi_count, 0) as poi_count,
             st_makeenvelope(x::bigint * p_cell_size, y::bigint * p_cell_size,
                             (x::bigint + 1) * p_cell_size, (y::bigint + 1) * p_cell_size, 32749) as geom
      from generate_series(floor(st_xmin(v_extent) / p_cell_size)::integer,
                           floor(st_xmax(v_extent) / p_cell_size)::integer) as x
      cross join generate_series(floor(st_ymin(v_extent) / p_cell_size)::integer,
                                 floor(st_ymax(v_extent) / p_cell_size)::integer) as y
      left join cell_totals t on t.cell_x = x and t.cell_y = y
    ), thresholds as (
      select percentile_cont(0.10) within group (order by poi_count) as p10,
             percentile_cont(0.25) within group (order by poi_count) as p25,
             percentile_cont(0.75) within group (order by poi_count) as p75,
             percentile_cont(0.90) within group (order by poi_count) as p90
      from cells
    ), clustered as (
      select *, st_clusterdbscan(geom, eps => p_eps_m, minpoints => p_minpoints)
                  over (order by source, source_id) as cluster_id
      from points
    ), hulls as (
      select cluster_id, count(*)::integer as poi_count,
             st_convexhull(st_collect(geom order by source, source_id)) as hull,
             st_centroid(st_collect(geom order by source, source_id)) as centroid
      from clustered
      where cluster_id is not null
      group by cluster_id
    ), cluster_category_counts as (
      select cluster_id, category_slug, count(*) as category_count
      from clustered
      where cluster_id is not null
      group by cluster_id, category_slug
    ), cluster_categories as (
      select distinct on (cluster_id) cluster_id, category_slug
      from cluster_category_counts
      order by cluster_id, category_count desc, category_slug
    ), cluster_shapes as (
      select h.cluster_id, h.poi_count, h.centroid, c.category_slug,
             -- Grid dan API membutuhkan poligon, termasuk untuk titik berimpit atau segaris.
             case when st_dimension(h.hull) < 2 then st_buffer(h.hull, 1) else h.hull end as geom
      from hulls h
      join cluster_categories c using (cluster_id)
    ), saved_clusters as (
      insert into public.hotspot_clusters
        (run_id, cluster_id, geom, centroid, poi_count, area_km2, density_per_km2, dominant_category)
      select v_run, cluster_id, st_multi(st_transform(geom, 4326)),
             st_transform(centroid, 4326)::geography, poi_count,
             round(st_area(geom)::numeric / 1000000, 3),
             round(poi_count * 1000000::numeric / st_area(geom)::numeric, 2), category_slug
      from cluster_shapes
      returning cluster_id
    ), saved_cells as (
      insert into public.grid_cells
        (run_id, cell_key, geom, centroid, poi_count, dominant_category, density_per_km2, class, cluster_id)
      select v_run, format('%s_%s', c.west, c.south), st_transform(c.geom, 4326),
             st_transform(st_centroid(c.geom), 4326)::geography, c.poi_count, c.category_slug,
             round(c.poi_count * 1000000::numeric / (p_cell_size::numeric * p_cell_size), 2),
             case when c.poi_count >= greatest(t.p90, 3) then 'hotspot'
                  when c.poi_count <= t.p25 then 'quiet'
                  else 'normal' end,
             (
               select h.cluster_id from cluster_shapes h
               where st_intersects(h.geom, st_centroid(c.geom))
               order by h.poi_count desc, h.cluster_id
               limit 1
             )
      from cells c cross join thresholds t
      returning class, poi_count
    ), totals as (
      select sum(poi_count)::integer as total_places,
             count(*) filter (where class = 'hotspot')::integer as hotspot_cells,
             count(*) filter (where class = 'quiet')::integer as quiet_cells
      from saved_cells
    )
    update public.analysis_runs r
    set status = 'success', finished_at = clock_timestamp(),
        params = r.params || jsonb_build_object('thresholds', to_jsonb(t)),
        total_places = s.total_places, hotspot_cells = s.hotspot_cells, quiet_cells = s.quiet_cells,
        clusters = (select count(*) from saved_clusters)
    from thresholds t cross join totals s
    where r.id = v_run;
  exception when others then
    update public.analysis_runs
    set status = 'failed', error = sqlerrm, finished_at = clock_timestamp()
    where id = v_run;
  end;

  return v_run;
end;
$$;

revoke all on function public.run_analysis(integer, integer, integer) from public, anon, authenticated;
grant execute on function public.run_analysis(integer, integer, integer) to service_role;
