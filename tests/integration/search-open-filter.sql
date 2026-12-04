begin;
set local plpgsql.check_asserts = on;

do $$
declare
  v_name text := 'Uji filter buka ' || gen_random_uuid()::text;
begin
  insert into public.places (source, source_id, name, category_slug, lat, lng, hours)
  select 'manual', gen_random_uuid()::text, v_name || ' ' || label, 'kafe', -7.7956, 110.3695, hours
  from (values ('A tutup', '{"rules":[]}'::jsonb), ('B jam belum diketahui', null)) as fixture(label, hours);

  set local role anon;
  assert (select total_count = 2 and is_open_now is false
          from public.search_places(p_q => v_name, p_sort => 'name', p_limit => 1)),
         'Pemanggil lama harus memperoleh hasil tanpa filter';
  assert (select total_count = 1 and name = v_name || ' B jam belum diketahui'
          from public.search_places(p_open_only => true, p_q => v_name, p_sort => 'name', p_limit => 1)),
         'Filter harus dijalankan sebelum penghitungan total dan LIMIT';
end;
$$;

rollback;
