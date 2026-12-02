-- Jalankan dengan role pemilik untuk memeriksa izin dan kuota tanpa menyimpan hit uji.
begin;

delete from public.rate_limit_hits where bucket = 'analysis:run';
insert into public.rate_limit_hits (bucket, hit_at)
values ('analysis:run', clock_timestamp() - interval '61 minutes');

set local role service_role;

do $$
declare
  v_retry integer;
begin
  assert public.claim_analysis_run_slot() = 0, 'Hit kedaluwarsa tidak mengurangi kuota';
  assert public.claim_analysis_run_slot() = 0, 'Slot kedua harus tersedia';
  assert public.claim_analysis_run_slot() = 0, 'Slot ketiga harus tersedia';
  v_retry := public.claim_analysis_run_slot();
  assert v_retry between 1 and 3600, 'Request keempat harus mendapat waktu tunggu';
  assert (select count(*) = 3 from public.rate_limit_hits where bucket = 'analysis:run'),
    'Request yang ditolak tidak menambah hit';
  assert not has_function_privilege('anon', 'public.claim_analysis_run_slot()', 'execute')
     and not has_function_privilege('authenticated', 'public.claim_analysis_run_slot()', 'execute'),
    'RPC kuota hanya tersedia untuk peran server';
end;
$$;

rollback;
