-- M1-04: upsert OSM + dedupe spasial/nama — DATABASE.md §7.4
-- Dedupe: POI lain dalam 30 m dengan similarity nama > 0.6 dilewati, sehingga
-- hasil OSM tidak menggandakan POI Overture yang sama.

create or replace function public.upsert_osm_places(p_rows jsonb)
returns jsonb
language plpgsql
set search_path = public, extensions
as $$
declare
  v_row       jsonb;
  v_geom      geography;
  v_name      text;
  v_source_id text;
  v_processed integer := 0;
  v_duplicate integer := 0;
begin
  if jsonb_typeof(p_rows) <> 'array' then
    raise exception 'p_rows harus berupa array JSON';
  end if;

  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_processed := v_processed + 1;
    v_name := nullif(trim(v_row->>'name'), '');
    v_source_id := nullif(trim(v_row->>'source_id'), '');

    if v_name is null or v_source_id is null then
      raise exception 'baris OSM tanpa name/source_id: %', v_row;
    end if;

    v_geom := st_setsrid(
      st_makepoint(
        (v_row->>'lng')::double precision,
        (v_row->>'lat')::double precision
      ),
      4326
    )::geography;

    -- Jangan dedupe terhadap baris OSM itu sendiri (idempotensi re-run).
    if exists (
      select 1
      from public.places p
      where not (p.source = 'osm' and p.source_id = v_source_id)
        and st_dwithin(p.geom, v_geom, 30)
        and similarity(lower(p.name), lower(v_name)) > 0.6
    ) then
      v_duplicate := v_duplicate + 1;
      continue;
    end if;

    insert into public.places (
      source, source_id, name, category_slug, category_raw, address,
      lat, lng, phone, website, hours_raw, updated_at
    )
    values (
      'osm', v_source_id, v_name,
      v_row->>'category_slug', v_row->>'category_raw', v_row->>'address',
      (v_row->>'lat')::double precision, (v_row->>'lng')::double precision,
      v_row->>'phone', v_row->>'website', v_row->>'hours_raw', now()
    )
    on conflict (source, source_id) do update set
      name          = excluded.name,
      category_slug = excluded.category_slug,
      category_raw  = excluded.category_raw,
      address       = excluded.address,
      lat           = excluded.lat,
      lng           = excluded.lng,
      phone         = excluded.phone,
      website       = excluded.website,
      hours_raw     = excluded.hours_raw,
      is_active     = true,
      updated_at    = now();
  end loop;

  return jsonb_build_object(
    'processed', v_processed,
    'duplicates', v_duplicate,
    'upserted', v_processed - v_duplicate
  );
end;
$$;

-- Hanya service_role (skrip ingest) yang boleh memanggil.
revoke all on function public.upsert_osm_places(jsonb) from public, anon, authenticated;
grant execute on function public.upsert_osm_places(jsonb) to service_role;

notify pgrst, 'reload schema';
