-- Membatasi penulisan lewat HTTP per akun. Identitas berasal dari JWT Supabase.
create function public.claim_user_write_slot(p_scope text)
returns integer
language plpgsql
security definer
set search_path = pg_catalog, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_limit integer;
  v_bucket text;
  v_now timestamptz;
  v_hits integer;
  v_oldest timestamptz;
begin
  if v_user is null then
    raise insufficient_privilege;
  end if;

  case p_scope
    when 'favorites' then v_limit := 30;
    when 'reviews' then v_limit := 10;
    else raise invalid_parameter_value;
  end case;

  v_bucket := concat('write:', p_scope, ':', v_user);
  perform pg_advisory_xact_lock(hashtextextended(v_bucket, 0));
  v_now := clock_timestamp();

  delete from public.rate_limit_hits
  where bucket = v_bucket and hit_at <= v_now - interval '1 minute';

  select count(*), min(hit_at) into v_hits, v_oldest
  from public.rate_limit_hits where bucket = v_bucket;

  if v_hits >= v_limit then
    return greatest(1, ceil(extract(epoch from v_oldest + interval '1 minute' - v_now))::integer);
  end if;

  insert into public.rate_limit_hits (bucket, hit_at) values (v_bucket, v_now);
  return 0;
end;
$$;

revoke all on function public.claim_user_write_slot(text) from public, anon;
grant execute on function public.claim_user_write_slot(text) to authenticated;
