-- Kuota bersama untuk request HTTP analisis, termasuk pemanggilan paralel.
create function public.claim_analysis_run_slot()
returns integer
language plpgsql
set search_path = pg_catalog, pg_temp
as $$
declare
  v_bucket constant text := 'analysis:run';
  v_now timestamptz;
  v_count integer;
  v_oldest timestamptz;
begin
  perform pg_advisory_xact_lock(hashtextextended(v_bucket, 0));
  v_now := clock_timestamp();

  delete from public.rate_limit_hits
  where bucket = v_bucket and hit_at <= v_now - interval '1 hour';

  select count(*), min(hit_at) into v_count, v_oldest
  from public.rate_limit_hits
  where bucket = v_bucket;

  if v_count >= 3 then
    return greatest(1, ceil(extract(epoch from v_oldest + interval '1 hour' - v_now))::integer);
  end if;

  insert into public.rate_limit_hits (bucket, hit_at) values (v_bucket, v_now);
  return 0;
end;
$$;

revoke all on function public.claim_analysis_run_slot() from public, anon, authenticated;
grant execute on function public.claim_analysis_run_slot() to service_role;
grant usage on sequence public.rate_limit_hits_id_seq to service_role;
