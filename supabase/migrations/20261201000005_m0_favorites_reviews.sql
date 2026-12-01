-- M0-07: tabel favorites + reviews + trigger refresh_place_rating (DATABASE.md §4.4–4.5)

create table public.favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  place_id   uuid not null references public.places(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create index favorites_place_idx on public.favorites (place_id);
create index favorites_user_recent_idx on public.favorites (user_id, created_at desc);

create table public.reviews (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  rating     smallint not null check (rating between 1 and 5),
  body       text check (char_length(body) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_user_place unique (place_id, user_id)
);

create index reviews_place_recent_idx on public.reviews (place_id, created_at desc);
create index reviews_user_idx on public.reviews (user_id);

-- Agregasi rating otomatis ke tempat induk saat insert/update/delete ulasan
create or replace function public.refresh_place_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_place uuid := coalesce(new.place_id, old.place_id);
begin
  update public.places p
  set rating_avg   = coalesce(s.avg_rating, 0),
      rating_count = coalesce(s.total, 0),
      updated_at   = now()
  from (
    select round(avg(rating)::numeric, 1) as avg_rating, count(*)::int as total
    from public.reviews
    where place_id = v_place
  ) s
  where p.id = v_place;

  return null;
end;
$$;

create trigger reviews_refresh_rating
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_place_rating();
