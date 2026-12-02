-- M2-07..10: warna kategori = token DESIGN §2.1 (pin peta & /categories),
-- plus RPC daftar kategori dengan jumlah POI aktif.

update public.categories c
set color = v.color,
    icon  = v.icon
from (values
  ('restoran',   'utensils',  '#F59E0B'),
  ('kafe',       'coffee',    '#14B8A6'),
  ('cepat_saji', 'burger',    '#EF4444'),
  ('warung',     'rice-bowl', '#22C55E'),
  ('toko_kue',   'cake',      '#EC4899'),
  ('food_court', 'store',     '#8B5CF6'),
  ('lainnya',    'ellipsis',  '#64748B')
) as v(slug, icon, color)
where c.slug = v.slug;

create or replace function public.categories_with_counts()
returns table (
  slug        text,
  label       text,
  icon        text,
  color       text,
  sort_order  smallint,
  place_count bigint
)
language sql
stable
as $$
  select c.slug,
         c.label,
         c.icon,
         c.color,
         c.sort_order,
         count(p.id) as place_count
  from public.categories c
  left join public.places p
    on p.category_slug = c.slug and p.is_active
  group by c.slug, c.label, c.icon, c.color, c.sort_order
  order by c.sort_order;
$$;

revoke all on function public.categories_with_counts() from public;
grant execute on function public.categories_with_counts() to anon, authenticated;

notify pgrst, 'reload schema';
