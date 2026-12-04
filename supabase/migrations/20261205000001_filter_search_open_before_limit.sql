-- Filter jam buka sebelum pemotongan hasil; tanda tangan lama tetap kompatibel.
create or replace function public.search_places(
  p_open_only  boolean,
  p_q          text             default null,
  p_min_lng    double precision default null,
  p_min_lat    double precision default null,
  p_max_lng    double precision default null,
  p_max_lat    double precision default null,
  p_categories text[]           default null,
  p_sort       text             default 'relevance',
  p_limit      integer          default 20,
  p_offset     integer          default 0
)
returns table (
  id             uuid,
  name           text,
  category_slug  text,
  category_label text,
  address        text,
  lat            double precision,
  lng            double precision,
  rating_avg     numeric,
  rating_count   integer,
  hours_raw      text,
  is_open_now    boolean,
  price_level    smallint,
  total_count    bigint
)
language sql
stable
as $$
  select p.id,
         p.name,
         p.category_slug,
         c.label as category_label,
         p.address,
         p.lat,
         p.lng,
         p.rating_avg,
         p.rating_count,
         p.hours_raw,
         public.is_open_now(p.hours) as is_open_now,
         p.price_level,
         count(*) over() as total_count
  from public.places p
  join public.categories c on c.slug = p.category_slug
  where p.is_active
    -- q kosong ditolak validasi API; null = tanpa filter nama.
    and (p_q is null or p.name ilike '%' || p_q || '%')
    and (
      p_min_lng is null or p_min_lat is null
      or p_max_lng is null or p_max_lat is null
      or (
        p.lng between p_min_lng and p_max_lng
        and p.lat between p_min_lat and p_max_lat
      )
    )
    and (p_categories is null or p.category_slug = any (p_categories))
    and (p_open_only is not true or coalesce(public.is_open_now(p.hours), true))
  order by
    -- `relevance`: kemiripan nama bila ada q, lalu rating; tanpa q = rating.
    case when p_sort = 'name' then lower(p.name) end asc,
    case
      when p_sort = 'relevance' and p_q is not null
        then similarity(p.name, p_q)
    end desc nulls last,
    case when p_sort = 'relevance' then p.rating_avg end desc nulls last,
    case when p_sort = 'relevance' then p.rating_count end desc,
    case when p_sort = 'rating' then p.rating_avg end desc nulls last,
    case when p_sort = 'rating' then p.rating_count end desc,
    lower(p.name) asc,
    p.id asc
  limit least(greatest(p_limit, 1), 50)
  offset greatest(p_offset, 0);
$$;

create or replace function public.search_places(
  p_q          text             default null,
  p_min_lng    double precision default null,
  p_min_lat    double precision default null,
  p_max_lng    double precision default null,
  p_max_lat    double precision default null,
  p_categories text[]           default null,
  p_sort       text             default 'relevance',
  p_limit      integer          default 20,
  p_offset     integer          default 0
)
returns table (
  id             uuid,
  name           text,
  category_slug  text,
  category_label text,
  address        text,
  lat            double precision,
  lng            double precision,
  rating_avg     numeric,
  rating_count   integer,
  hours_raw      text,
  is_open_now    boolean,
  price_level    smallint,
  total_count    bigint
)
language sql
stable
as $$
  select * from public.search_places(
    false, p_q, p_min_lng, p_min_lat, p_max_lng, p_max_lat,
    p_categories, p_sort, p_limit, p_offset
  );
$$;

revoke all on function public.search_places(
  boolean, text, double precision, double precision, double precision, double precision,
  text[], text, integer, integer
) from public;
grant execute on function public.search_places(
  boolean, text, double precision, double precision, double precision, double precision,
  text[], text, integer, integer
) to anon, authenticated;

notify pgrst, 'reload schema';
