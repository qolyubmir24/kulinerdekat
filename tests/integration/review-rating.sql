-- Gunakan role pemilik untuk membuat fixture, lalu uji dengan RLS aktif.
begin;
set local plpgsql.check_asserts = on;

do $$
declare
  v_place uuid := gen_random_uuid();
  v_other_place uuid := gen_random_uuid();
  v_first_user uuid := gen_random_uuid();
  v_second_user uuid := gen_random_uuid();
  v_third_user uuid := gen_random_uuid();
  v_review uuid;
  v_updated_review uuid;
begin
  insert into auth.users (id, email)
  select id, id::text || '@example.test'
  from unnest(array[v_first_user, v_second_user, v_third_user]) as account(id);

  insert into public.places (id, source, source_id, name, category_slug, lat, lng)
  values (v_place, 'manual', v_place::text, 'Tempat uji rating', 'kafe', -7.7956, 110.3695),
         (v_other_place, 'manual', v_other_place::text, 'Tempat pembanding', 'kafe', -7.7956, 110.3696);

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', v_first_user)::text, true);

  assert (select (rating_avg, rating_count) = (0.0, 0) from public.places where id = v_place),
    'Tempat baru harus memiliki agregat nol';

  insert into public.reviews (place_id, user_id, rating)
  values (v_place, v_first_user, 1)
  returning id into v_review;
  assert (select (rating_avg, rating_count) = (1.0, 1) from public.places where id = v_place),
    'Ulasan pertama harus langsung muncul pada agregat';

  insert into public.reviews (place_id, user_id, rating)
  values (v_other_place, v_first_user, 5);

  begin
    insert into public.reviews (place_id, user_id, rating)
    values (v_place, v_first_user, 5);
    raise exception 'Insert kedua oleh akun yang sama harus ditolak';
  exception
    when unique_violation then null;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', v_second_user)::text, true);
  insert into public.reviews (place_id, user_id, rating)
  values (v_place, v_second_user, 4);

  update public.reviews set rating = 5 where id = v_review;
  assert not found, 'Akun lain tidak boleh mengubah ulasan';
  delete from public.reviews where id = v_review;
  assert not found, 'Akun lain tidak boleh menghapus ulasan';
  assert (select (rating_avg, rating_count) = (2.5, 2) from public.places where id = v_place),
    'Percobaan perubahan akun lain tidak boleh memengaruhi agregat';

  perform set_config('request.jwt.claims', json_build_object('sub', v_third_user)::text, true);
  insert into public.reviews (place_id, user_id, rating)
  values (v_place, v_third_user, 5);
  assert (select (rating_avg, rating_count) = (3.3, 3) from public.places where id = v_place),
    'Tiga ulasan harus dihitung dan rata-rata dibulatkan ke satu desimal';

  perform set_config('request.jwt.claims', json_build_object('sub', v_first_user)::text, true);
  update public.reviews set rating = 2, body = 'Ulasan diperbarui'
  where id = v_review
  returning id into v_updated_review;
  assert v_updated_review = v_review, 'Perubahan harus mempertahankan identitas ulasan';
  assert (select (rating_avg, rating_count) = (3.7, 3) from public.places where id = v_place),
    'Perubahan rating harus memperbarui rata-rata tanpa menambah jumlah ulasan';

  delete from public.reviews where id = v_review;
  assert (select (rating_avg, rating_count) = (4.5, 2) from public.places where id = v_place),
    'Menghapus satu ulasan harus menghitung ulang rata-rata dan jumlah';

  perform set_config('request.jwt.claims', json_build_object('sub', v_second_user)::text, true);
  delete from public.reviews where place_id = v_place and user_id = v_second_user;

  perform set_config('request.jwt.claims', json_build_object('sub', v_third_user)::text, true);
  delete from public.reviews where place_id = v_place and user_id = v_third_user;

  set local role anon;
  perform set_config('request.jwt.claims', '{}', true);
  assert (select (rating_avg, rating_count) = (0.0, 0) from public.places where id = v_place),
    'Setelah ulasan terakhir dihapus, tamu harus melihat agregat nol';
  assert (select (rating_avg, rating_count) = (5.0, 1) from public.places where id = v_other_place),
    'Agregat tempat lain tidak boleh berubah';
end;
$$;

rollback;
