-- Seed pengembangan: 10 POI contoh di pusat kota Yogyakarta.
-- Hanya untuk dev (`supabase db reset`); bukan data produksi.
-- Kategori berasal dari migrasi (insert on conflict do nothing).
insert into public.categories (slug, label, icon, color, sort_order) values
  ('restoran',   'Restoran',   'utensils',  '#F59E0B', 1),
  ('kafe',       'Kafe',       'coffee',    '#B45309', 2),
  ('cepat_saji', 'Cepat Saji', 'burger',    '#EA580C', 3),
  ('warung',     'Warung',     'rice-bowl', '#CA8A04', 4),
  ('toko_kue',   'Toko Kue',   'cake',      '#DB2777', 5),
  ('food_court', 'Food Court', 'store',     '#0D9488', 6),
  ('lainnya',    'Lainnya',    'ellipsis',  '#64748B', 99)
on conflict (slug) do nothing;

insert into public.places
  (source, source_id, name, category_slug, address, lat, lng, phone, hours_raw, hours, price_level, confidence)
values
  ('manual', 'dev-001', 'Warung Sego Sambel Sagan',  'warung',     'Jl. Sagan No. 12, Mergangsan',             -7.7921, 110.3722, '+62 274 555 0001', 'Mo-Su 07:00-20:00',
   '{"raw":"Mo-Su 07:00-20:00","rules":[{"days":[1,2,3,4,5,6,7],"open":"07:00","close":"20:00"}]}', 1, 1.00),
  ('manual', 'dev-002', 'Kopi Klotok',               'kafe',       'Jl. Kaliurang KM 5, Sleman',                 -7.7502, 110.3861, '+62 274 555 0002', 'Mo-Su 08:00-22:00',
   '{"raw":"Mo-Su 08:00-22:00","rules":[{"days":[1,2,3,4,5,6,7],"open":"08:00","close":"22:00"}]}', 2, 1.00),
  ('manual', 'dev-003', 'Nasi Goreng Pak Ijo',       'warung',     'Jl. Prawirotaman No. 33',                    -7.8058, 110.3687, NULL, 'Tu-Sa 09:00-23:00',
   '{"raw":"Tu-Sa 09:00-23:00","rules":[{"days":[2,3,4,5,6],"open":"09:00","close":"23:00"}]}', 1, 1.00),
  ('manual', 'dev-004', 'Restoran Gudeg Yu Djum',    'restoran',   'Jl. Kencong No. 24',                         -7.8005, 110.3655, '+62 274 555 0004', 'Mo-Su 10:00-21:00',
   '{"raw":"Mo-Su 10:00-21:00","rules":[{"days":[1,2,3,4,5,6,7],"open":"10:00","close":"21:00"}]}', 2, 1.00),
  ('manual', 'dev-005', 'Bakeri Mbak Tuti',          'toko_kue',   'Jl. Malioboro No. 128',                      -7.8287, 110.3739, '+62 274 555 0005', 'Mo-Su 07:00-21:00',
   '{"raw":"Mo-Su 07:00-21:00","rules":[{"days":[1,2,3,4,5,6,7],"open":"07:00","close":"21:00"}]}', 2, 1.00),
  ('manual', 'dev-006', 'Food Court Ramayana',        'food_court', 'Jl. Sisingamangaraja No. 108',              -7.7744, 110.4635, NULL, 'Mo-Su 10:00-22:00',
   '{"raw":"Mo-Su 10:00-22:00","rules":[{"days":[1,2,3,4,5,6,7],"open":"10:00","close":"22:00"}]}', 2, 1.00),
  ('manual', 'dev-007', 'Bakso Ngehe Pak Kumis',     'cepat_saji', 'Jl. Mataram No. 8',                          -7.7858, 110.3870, '+62 274 555 0007', 'Mo-Su 08:00-14:00',
   '{"raw":"Mo-Su 08:00-14:00","rules":[{"days":[1,2,3,4,5,6,7],"open":"08:00","close":"14:00"}]}', 1, 1.00),
  ('manual', 'dev-008', 'Kafe Taman Pintar',          'kafe',       'Jl. Gejayan No. 1',                          -7.7545, 110.3740, NULL, 'Tu-Su 09:00-23:00',
   '{"raw":"Tu-Su 09:00-23:00","rules":[{"days":[2,3,4,5,6,7],"open":"09:00","close":"23:00"}]}', 2, 1.00),
  ('manual', 'dev-009', 'Sate Kambing Mbak Yuli',     'restoran',   'Jl. Wates KM 3,4, Depok, Sleman',            -7.7668, 110.3523, '+62 274 555 0009', 'We-Mo 17:00-01:00',
   '{"raw":"We-Mo 17:00-01:00","rules":[{"days":[1,3,4,5,6,7],"open":"17:00","close":"23:59"},{"days":[1,2,4,5,6,7],"open":"00:00","close":"01:00"}]}', 2, 1.00),
  ('manual', 'dev-010', 'Gurame Pesantren',          'lainnya',     'Jl. Kaliurang No. 76, Sleman',               -7.7623, 110.3914, '+62 274 555 0010', 'Mo-Su 09:00-22:00',
   '{"raw":"Mo-Su 09:00-22:00","rules":[{"days":[1,2,3,4,5,6,7],"open":"09:00","close":"22:00"}]}', 3, 1.00)
on conflict (source, source_id) do update
  set name = excluded.name,
      category_slug = excluded.category_slug,
      address = excluded.address,
      lat = excluded.lat,
      lng = excluded.lng,
      phone = excluded.phone,
      hours_raw = excluded.hours_raw,
      hours = excluded.hours,
      price_level = excluded.price_level,
      is_active = true;
