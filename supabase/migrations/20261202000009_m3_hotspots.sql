create function public.hotspots_list(
  p_min_lng double precision default null,
  p_min_lat double precision default null,
  p_max_lng double precision default null,
  p_max_lat double precision default null,
  p_min_places integer default 20,
  p_sort text default 'density',
  p_limit integer default 50
)
returns jsonb
language sql stable
set search_path = public, extensions, pg_temp
as $$
  with latest as (
    select id, params, finished_at from public.analysis_runs where id = public.latest_run_id()
  ), matched as (
    select h.cluster_id, h.label, h.poi_count, h.area_km2, h.density_per_km2,
           h.geom, h.centroid, c.slug as category_slug, c.label as category_label,
           case p_sort when 'places' then h.poi_count when 'area' then h.area_km2
                       else h.density_per_km2 end as sort_value
    from latest r
    join public.hotspot_clusters h on h.run_id = r.id
    left join public.categories c on c.slug = h.dominant_category
    where h.poi_count >= greatest(p_min_places, 1)
      and (p_min_lng is null
           or st_intersects(h.geom, st_makeenvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326)))
  ), page as (
    select cluster_id, label, poi_count, area_km2, density_per_km2, geom, centroid,
           category_slug, category_label, sort_value
    from matched
    order by sort_value desc, cluster_id
    limit least(greatest(p_limit, 1), 250)
  )
  select jsonb_build_object(
    'data', coalesce((
      select jsonb_agg(jsonb_build_object(
        'cluster_id', h.cluster_id, 'label', coalesce(nullif(h.label, ''), 'Klaster #' || h.cluster_id),
        'poi_count', h.poi_count, 'area_km2', h.area_km2, 'density_per_km2', h.density_per_km2,
        'dominant_category', case when h.category_slug is not null
          then jsonb_build_object('slug', h.category_slug, 'label', h.category_label) end,
        'centroid', jsonb_build_object('lat', st_y(h.centroid::geometry), 'lng', st_x(h.centroid::geometry)),
        'geom', st_asgeojson(st_forcepolygonccw(h.geom), 9, 0)::jsonb
      ) order by h.sort_value desc, h.cluster_id) from page h
    ), '[]'::jsonb),
    'meta', jsonb_build_object(
      'run_id', r.id, 'computed_at', r.finished_at, 'total', (select count(*) from matched),
      'thresholds', jsonb_build_object(
        'eps_m', coalesce(r.params->'eps_m', '300'::jsonb),
        'minpoints', coalesce(r.params->'minpoints', '8'::jsonb)
      )
    )
  ) from latest r;
$$;

create function public.hotspot_detail(p_cluster_id integer)
returns jsonb
language sql stable
set search_path = public, extensions, pg_temp
as $$
  with latest as (
    select id, finished_at from public.analysis_runs where id = public.latest_run_id()
  ), cluster as (
    select h.cluster_id, h.label, h.poi_count, h.area_km2, h.density_per_km2, h.geom,
           c.slug as category_slug, c.label as category_label
    from latest r
    join public.hotspot_clusters h on h.run_id = r.id and h.cluster_id = p_cluster_id
    left join public.categories c on c.slug = h.dominant_category
  ), places_in_polygon as (
    select p.id, p.name, p.category_slug, p.rating_avg, p.rating_count
    from cluster h join public.places p on st_intersects(p.geom, h.geom::geography)
    where p.is_active
  ), category_counts as (
    select c.slug, c.label, count(*) as amount
    from places_in_polygon p join public.categories c on c.slug = p.category_slug
    group by c.slug, c.label
  ), top_places as (
    select id, name, rating_avg, rating_count
    from places_in_polygon
    order by rating_avg desc, rating_count desc, lower(name), id
    limit 5
  )
  select jsonb_build_object(
    'data', (
      select jsonb_build_object(
        'cluster_id', h.cluster_id, 'label', coalesce(nullif(h.label, ''), 'Klaster #' || h.cluster_id),
        'poi_count', h.poi_count, 'area_km2', h.area_km2, 'density_per_km2', h.density_per_km2,
        'dominant_category', case when h.category_slug is not null
          then jsonb_build_object('slug', h.category_slug, 'label', h.category_label) end,
        'category_breakdown', coalesce((
          select jsonb_agg(jsonb_build_object('slug', slug, 'label', label, 'count', amount)
                           order by amount desc, slug) from category_counts
        ), '[]'::jsonb),
        'top_places', coalesce((
          select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'rating',
                           jsonb_build_object('avg', rating_avg, 'count', rating_count))
                           order by rating_avg desc, rating_count desc, lower(name), id) from top_places
        ), '[]'::jsonb)
      ) from cluster h
    ),
    'meta', jsonb_build_object('run_id', r.id, 'computed_at', r.finished_at)
  ) from latest r;
$$;

create or replace function public.stats_summary()
returns table (
  total_places integer, hotspot_cells integer, quiet_cells integer,
  clusters integer, area_km2 numeric, computed_at timestamptz
)
language sql stable
set search_path = public, extensions, pg_temp
as $$
  select coalesce(r.total_places, g.total_places),
         coalesce(r.hotspot_cells, g.hotspot_cells),
         coalesce(r.quiet_cells, g.quiet_cells),
         h.clusters, h.area_km2, r.finished_at
  from public.analysis_runs r
  left join lateral (
    select coalesce(sum(poi_count), 0)::integer as total_places,
           count(*) filter (where class = 'hotspot')::integer as hotspot_cells,
           count(*) filter (where class = 'quiet')::integer as quiet_cells
    from public.grid_cells where run_id = r.id
  ) g on r.total_places is null or r.hotspot_cells is null or r.quiet_cells is null
  cross join lateral (
    select count(*)::integer as clusters,
           coalesce(round(st_area(st_transform(st_union(geom), 32749))::numeric / 1000000, 2), 0) as area_km2
    from public.hotspot_clusters where run_id = r.id and poi_count >= 20
  ) h
  where r.id = public.latest_run_id();
$$;

revoke all on function public.hotspots_list(double precision, double precision, double precision, double precision, integer, text, integer) from public;
revoke all on function public.hotspot_detail(integer) from public;
grant execute on function public.hotspots_list(double precision, double precision, double precision, double precision, integer, text, integer) to anon, authenticated;
grant execute on function public.hotspot_detail(integer) to anon, authenticated;
