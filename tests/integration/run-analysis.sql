-- Jalankan setelah migrasi. Semua run uji dibatalkan pada akhir transaksi.
begin isolation level repeatable read;

do $$
declare
  first_run uuid := public.run_analysis();
  second_run uuid := public.run_analysis();
  failed_run uuid := public.run_analysis(p_cell_size => 0);
begin
  assert first_run <> second_run, 'Pemanggilan ulang harus menghasilkan UUID berbeda';
  assert (select count(*) = 2 from public.analysis_runs
          where id in (first_run, second_run) and status = 'success'), 'Kedua run harus sukses';
  assert (select status = 'failed' and error is not null and finished_at is not null
          from public.analysis_runs where id = failed_run), 'Kegagalan harus tercatat';
  assert not exists (select 1 from public.grid_cells where run_id = failed_run)
     and not exists (select 1 from public.hotspot_clusters where run_id = failed_run),
     'Run gagal tidak boleh memiliki hasil';
  assert public.latest_run_id() = second_run, 'Pembacaan publik harus memakai run sukses terbaru';

  assert (select total_places = (select count(*) from public.places
                                where is_active and lng between 110.30 and 110.50
                                  and lat between -7.90 and -7.65)
          from public.analysis_runs where id = first_run), 'Setiap POI dalam bbox harus dihitung sekali';
  assert (select jsonb_agg(to_jsonb(g) - 'run_id' order by cell_key)
          from public.grid_cells g where run_id = first_run)
       is not distinct from (select jsonb_agg(to_jsonb(g) - 'run_id' order by cell_key)
                             from public.grid_cells g where run_id = second_run), 'Grid harus reproduksibel';
  assert (select jsonb_agg(to_jsonb(h) - array['run_id', 'created_at'] order by cluster_id)
          from public.hotspot_clusters h where run_id = first_run)
       is not distinct from (select jsonb_agg(to_jsonb(h) - array['run_id', 'created_at'] order by cluster_id)
                             from public.hotspot_clusters h where run_id = second_run), 'Klaster harus reproduksibel';
  assert not has_function_privilege('anon', 'public.run_analysis(integer, integer, integer)', 'execute')
     and not has_function_privilege('authenticated', 'public.run_analysis(integer, integer, integer)', 'execute')
     and has_function_privilege('service_role', 'public.run_analysis(integer, integer, integer)', 'execute'),
     'RPC hanya boleh dijalankan oleh service_role atau pemilik fungsi';
end;
$$;

rollback;
