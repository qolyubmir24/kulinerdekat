-- M0-04: tabel kategori + seed 7 kategori (DATABASE.md §4.1)
create table public.categories (
  slug        text primary key,
  label       text not null,
  icon        text not null default 'utensils',
  color       text not null default '#F59E0B',
  sort_order  smallint not null default 0,
  created_at  timestamptz not null default now()
);

comment on table public.categories is 'Kategori kuliner hasil normalisasi taksonomi Overture/OSM';

insert into public.categories (slug, label, icon, color, sort_order) values
  ('restoran',   'Restoran',   'utensils',  '#F59E0B', 1),
  ('kafe',       'Kafe',       'coffee',    '#B45309', 2),
  ('cepat_saji', 'Cepat Saji', 'burger',    '#EA580C', 3),
  ('warung',     'Warung',     'rice-bowl', '#CA8A04', 4),
  ('toko_kue',   'Toko Kue',   'cake',      '#DB2777', 5),
  ('food_court', 'Food Court', 'store',     '#0D9488', 6),
  ('lainnya',    'Lainnya',    'ellipsis',  '#64748B', 99)
on conflict (slug) do nothing;
