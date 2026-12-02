-- M1-05: update massal jam buka ternormalisasi — DATABASE.md §7.3
-- Dipanggil skrip `pnpm data:hours` (service_role), bukan oleh client.

create or replace function public.update_places_hours(p_rows jsonb)
returns integer
language sql
as $$
  with updated as (
    update public.places p
    set hours      = row.value->'hours',
        updated_at = now()
    from jsonb_array_elements(p_rows) as row(value)
    where p.id = (row.value->>'id')::uuid
    returning 1
  )
  select count(*)::integer from updated;
$$;

revoke all on function public.update_places_hours(jsonb) from public, anon, authenticated;
grant execute on function public.update_places_hours(jsonb) to service_role;

notify pgrst, 'reload schema';
