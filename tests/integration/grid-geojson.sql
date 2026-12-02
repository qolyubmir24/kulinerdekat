-- Fixture ditulis dalam transaksi dan selalu dibatalkan setelah pengujian.
begin;

insert into public.analysis_runs (id, status, params, finished_at) values
  ('48de6ff1-69cd-4153-8dfc-1e543af11021', 'success', '{"cell_size_m":500}', now() + interval '1 day'),
  ('48de6ff1-69cd-4153-8dfc-1e543af11022', 'failed', '{}', now() + interval '2 days');

insert into public.grid_cells (run_id, cell_key, geom, centroid, poi_count, class)
select '48de6ff1-69cd-4153-8dfc-1e543af11021', cell_key, geom,
       st_centroid(geom)::geography, poi_count, class
from (values
  ('a', st_makeenvelope(110.30, -7.80, 110.31, -7.79, 4326), 0, 'quiet'),
  ('b', st_makeenvelope(110.31, -7.80, 110.32, -7.79, 4326), 10, 'hotspot')
) as fixture(cell_key, geom, poi_count, class);

set local role anon;

do $$
declare
  first_page jsonb := public.grid_geojson(110.30, -7.90, 110.50, -7.65, p_limit => 1);
  second_page jsonb := public.grid_geojson(110.30, -7.90, 110.50, -7.65, p_limit => 1, p_offset => 1);
  selected_cell jsonb := public.grid_geojson(110.305, -7.799, 110.309, -7.792, p_class => 'quiet');
  empty_page jsonb := public.grid_geojson(111, -8, 112, -7);
begin
  assert first_page #>> '{meta,run_id}' = '48de6ff1-69cd-4153-8dfc-1e543af11021',
    'Run gagal yang lebih baru harus diabaikan';
  assert first_page #> '{meta,total}' = '2'::jsonb and first_page #> '{meta,returned}' = '1'::jsonb,
    'Jumlah total dan jumlah halaman harus berbeda sesuai limit';
  assert first_page #>> '{data,features,0,id}' = 'a' and second_page #>> '{data,features,0,id}' = 'b',
    'Urutan paginasi harus stabil';
  assert selected_cell #>> '{data,features,0,geometry,type}' = 'Polygon', 'Hasil harus berupa GeoJSON Polygon';
  assert selected_cell #> '{meta,total}' = '1'::jsonb and selected_cell #>> '{data,features,0,id}' = 'a',
    'Filter bbox dan kelas harus diterapkan';
  assert selected_cell #> '{meta,thresholds,p90}' = '9'::jsonb,
    'Ambang run lama dihitung dari seluruh sel, termasuk yang di luar bbox';
  assert empty_page #> '{data,features}' = '[]'::jsonb and empty_page #> '{meta,total}' = '0'::jsonb,
    'Bbox tanpa sel harus mengembalikan koleksi kosong';
end;
$$;

rollback;
