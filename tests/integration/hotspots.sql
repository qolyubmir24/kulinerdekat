-- Fixture dibuat dalam transaksi dan dibatalkan setelah pengujian.
begin;

insert into public.analysis_runs (id, status, params, total_places, hotspot_cells, quiet_cells, finished_at)
values ('8d1572b1-0000-4000-8000-000000000001', 'success', '{"eps_m":350,"minpoints":9}',
        91, 4, 2, now() + interval '1 day');

insert into public.hotspot_clusters
  (run_id, cluster_id, label, geom, centroid, poi_count, area_km2, density_per_km2, dominant_category)
select '8d1572b1-0000-4000-8000-000000000001', v.cluster_id, v.label,
       st_multi(v.geom), st_centroid(v.geom)::geography, v.poi_count,
       round(st_area(st_transform(v.geom, 32749))::numeric / 1000000, 3),
       v.density, 'kafe'
from (values
  (0, null, st_makeenvelope(110.60, -7.95, 110.61, -7.94, 4326), 40, 30),
  (1, 'Fixture kawasan', st_makeenvelope(110.60, -7.95, 110.61, -7.94, 4326), 32, 50),
  (2, null, st_makeenvelope(110.70, -7.95, 110.71, -7.94, 4326), 19, 100)
) v(cluster_id, label, geom, poi_count, density);

insert into public.places (source, source_id, name, category_slug, lat, lng, rating_avg, rating_count, is_active)
values ('manual', 'test-m3-04-a', 'Fixture A', 'kafe', -7.945, 110.605, 4.5, 8, true),
       ('manual', 'test-m3-04-b', 'Fixture B', 'restoran', -7.945, 110.606, 4.8, 2, true),
       ('manual', 'test-m3-04-c', 'Fixture C', 'restoran', -7.945, 110.607, 5.0, 20, false),
       ('manual', 'test-m3-04-d', 'Fixture D', 'restoran', -7.945, 110.620, 5.0, 20, true);

set local role anon;

do $$
declare
  listing jsonb := public.hotspots_list(p_limit => 1);
  sorted jsonb := public.hotspots_list(p_sort => 'places');
  filtered jsonb := public.hotspots_list(110.69, -7.96, 110.72, -7.93, p_min_places => 10);
  detail jsonb := public.hotspot_detail(0);
  summary record;
begin
  assert listing #> '{meta,total}' = '2'::jsonb and jsonb_array_length(listing->'data') = 1,
    'Ambang default dan total sebelum limit harus berlaku';
  assert listing #> '{data,0,cluster_id}' = '1'::jsonb
     and listing #>> '{data,0,geom,type}' = 'MultiPolygon'
     and listing #> '{meta,thresholds,eps_m}' = '350'::jsonb, 'Urutan kepadatan dan GeoJSON harus benar';
  assert sorted #> '{data,0,cluster_id}' = '0'::jsonb, 'Sort berdasarkan jumlah POI harus benar';
  assert filtered #> '{meta,total}' = '1'::jsonb and filtered #> '{data,0,cluster_id}' = '2'::jsonb,
    'Irisan bbox dan minimum khusus harus berlaku';
  assert detail #>> '{data,label}' = 'Klaster #0' and detail #> '{data,poi_count}' = '40'::jsonb,
    'Klaster 0 dan hit dari run harus tersedia';
  assert jsonb_array_length(detail #> '{data,top_places}') = 2
     and detail #>> '{data,top_places,0,name}' = 'Fixture B'
     and jsonb_array_length(detail #> '{data,category_breakdown}') = 2,
    'Detail hanya memuat POI aktif dalam poligon dan terurut rating';
  assert public.hotspot_detail(999)->'data' = 'null'::jsonb, 'Klaster yang tidak ada harus kosong';
  select * into summary from public.stats_summary();
  assert summary.total_places = 91 and summary.hotspot_cells = 4 and summary.quiet_cells = 2,
    'Ringkasan harus memakai snapshot run';
  assert summary.clusters = 2 and summary.area_km2 between 1 and 1.4,
    'Luas hanya menghitung poligon hotspot dan irisan dihitung sekali';
end;
$$;

rollback;
