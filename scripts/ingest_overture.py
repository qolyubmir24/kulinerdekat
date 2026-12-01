#!/usr/bin/env python
"""Ingest Overture Maps Places -> public.places (M1-01 + M1-03).

Alur (DATABASE.md §7.1):
    S3 Parquet --DuckDB bbox+confidence--> baris terfilter
               --map_category--> payload
               --Supabase REST (upsert on source,source_id)--> places

Contoh:
    python -m scripts.ingest_overture --dry-run
    python -m scripts.ingest_overture --limit 500 --dry-run
    python -m scripts.ingest_overture            # upload penuh
    python -m scripts.ingest_overture --output data/overture.parquet --no-upload
"""

from __future__ import annotations

import argparse
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable, Sequence

import duckdb
import requests

from scripts.lib.categories import FALLBACK_SLUG, map_category
from scripts.lib.envfile import load_env, require_env

# Rilis dikunci agar hasil reproducible (DATABASE.md §7.1).
DEFAULT_RELEASE = "2026-11-18.0"
BUCKET = "s3://overturemaps-us-west-2"
SOURCE = "overture"
DEFAULT_BATCH = 500

# Filter metodologi: bbox studi, confidence, status operasional, dan
# hanya venue makanan/minuman (lihat DATABASE.md §7.1).
WHERE_SQL = """
  bbox.xmin > 110.30 AND bbox.xmax < 110.50
  AND bbox.ymin > -7.90 AND bbox.ymax < -7.65
  AND confidence >= 0.5
  AND trim(names.primary) <> ''
  AND coalesce(operating_status, 'open') NOT IN
      ('closed', 'temporarily_closed', 'permanently_closed')
  AND (
    list_contains(taxonomy.hierarchy, 'food_and_drink')
    OR regexp_matches(
      lower(coalesce(taxonomy.primary, basic_category, '')),
      'restaurant|cafe|coffee|bakery|dessert|ice_cream|juice|tea_room|food'
    )
  )
  -- Buang toko/distributor bahan makanan, katering, tur kuliner, dan venue
  -- alkohol: bukan "tempat makan" yang dicari pengguna (DATABASE.md §7.1).
  AND lower(coalesce(taxonomy.primary, basic_category, '')) NOT IN (
    'health_food_store', 'food_beverage_distributor', 'food_and_beverage_store',
    'food_tour', 'food_delivery_service', 'food_service', 'specialty_foods_store',
    'bar', 'lounge', 'pub', 'beer_garden', 'beer_bar', 'winery', 'brewery',
    'distillery', 'speakeasy', 'alcoholic_beverage_venue'
  )
"""


def build_query(release: str, limit: int | None = None) -> str:
    """SQL ekstraksi dengan kolom yang sudah dinormalisasi."""
    glob = f"{BUCKET}/release/{release}/theme=places/type=place/*.parquet"
    limit_sql = f"LIMIT {int(limit)}" if limit else ""
    return f"""
      SELECT
        id                                   AS source_id,
        substr(trim(names.primary), 1, 200)  AS name,
        nullif(lower(coalesce(
          nullif(taxonomy.primary, ''),
          nullif(basic_category, '')
        )), '')                              AS category_raw,
        nullif(trim(coalesce(addresses[1].freeform, '')), '') AS address,
        ST_X(geometry)                       AS lng,
        ST_Y(geometry)                       AS lat,
        confidence,
        nullif(trim(coalesce(phones[1], '')), '')    AS phone,
        nullif(trim(coalesce(websites[1], '')), '')  AS website
      FROM read_parquet('{glob}')
      WHERE {WHERE_SQL}
      ORDER BY id
      {limit_sql}
    """


def to_payload(row: Sequence[Any], updated_at: str) -> dict[str, Any]:
    """Ubah satu baris hasil query menjadi payload PostgREST."""
    source_id, name, category_raw, address, lng, lat, confidence, phone, website = row
    return {
        "source": SOURCE,
        "source_id": source_id,
        "name": name,
        "category_slug": map_category(category_raw),
        "category_raw": category_raw,
        "address": address,
        "lat": lat,
        "lng": lng,
        "phone": phone,
        "website": website,
        "confidence": round(float(confidence), 2),
        "updated_at": updated_at,
    }


def connect_duckdb() -> duckdb.DuckDBPyConnection:
    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs;")
    con.execute("INSTALL spatial; LOAD spatial;")
    con.execute("SET s3_region = 'us-west-2';")
    con.execute("SET enable_progress_bar = false;")
    con.execute("SET threads = 4;")
    return con


def write_parquet(con: duckdb.DuckDBPyConnection, sql: str, output: Path) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    target = str(output.resolve()).replace("'", "''")
    con.execute(f"COPY ({sql}) TO '{target}' (FORMAT parquet)")
    print(f"  staging ditulis: {output} ({output.stat().st_size / 1024 / 1024:.2f} MB)")


def upsert_batch(
    session: requests.Session,
    url: str,
    api_key: str,
    rows: list[dict[str, Any]],
    retries: int = 4,
) -> None:
    endpoint = f"{url}/rest/v1/places?on_conflict=source,source_id"
    headers = {
        "apikey": api_key,
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=minimal",
    }
    for attempt in range(retries + 1):
        response = session.post(endpoint, headers=headers, json=rows, timeout=60)
        if response.status_code < 300:
            return
        retryable = response.status_code in (429, 500, 502, 503, 504)
        if retryable and attempt < retries:
            time.sleep(2**attempt)
            continue
        raise RuntimeError(
            f"Upsert gagal ({response.status_code}): {response.text[:300]}"
        )


def iter_rows(con: duckdb.DuckDBPyConnection, sql: str, batch: int) -> Iterable[list[Any]]:
    cursor = con.execute(sql)
    while True:
        rows = cursor.fetchmany(batch)
        if not rows:
            return
        yield rows


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Ingest Overture Maps Places ke tabel public.places."
    )
    parser.add_argument(
        "--release", default=DEFAULT_RELEASE, help=f"rilis Overture (default {DEFAULT_RELEASE})"
    )
    parser.add_argument("--limit", type=int, default=None, help="batasi jumlah baris (uji cepat)")
    parser.add_argument("--batch-size", type=int, default=DEFAULT_BATCH, help="baris per request")
    parser.add_argument("--dry-run", action="store_true", help="hitung & petakan tanpa upload")
    parser.add_argument("--no-upload", action="store_true", help="lewati upload ke Supabase")
    parser.add_argument("--output", type=Path, default=None, help="simpan staging ke parquet")
    args = parser.parse_args(argv)

    if args.batch_size < 1:
        parser.error("--batch-size minimal 1")

    load_env()
    sql = build_query(args.release, args.limit)
    print(f"Overture release : {args.release}")
    print(f"Filter           : bbox studi, confidence >= 0.5, venue makanan")

    started = time.monotonic()
    con = connect_duckdb()

    upload = not (args.dry_run or args.no_upload)
    url = api_key = ""
    session = requests.Session()
    if upload:
        env = require_env("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY")
        url = env["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
        api_key = env["SUPABASE_SERVICE_ROLE_KEY"]

    if args.output:
        write_parquet(con, sql, args.output)

    updated_at = datetime.now(timezone.utc).isoformat()
    counts: Counter[str] = Counter()
    total = 0

    for rows in iter_rows(con, sql, args.batch_size):
        payload = [to_payload(row, updated_at) for row in rows]
        counts.update(item["category_slug"] for item in payload)
        total += len(payload)

        if upload:
            upsert_batch(session, url, api_key, payload)
            print(f"  upsert {total:,} baris...", flush=True)

    elapsed = time.monotonic() - started
    lainnya = counts.get(FALLBACK_SLUG, 0)
    share = (lainnya / total * 100) if total else 0.0
    print(f"\nSelesai: {total:,} POI dalam {elapsed:.1f}s")
    for slug, count in counts.most_common():
        print(f"  {slug:10} {count:>7,}")
    print(f"  lainnya   {share:.2f}% (target < 5%, DATABASE.md §10)")

    if args.dry_run:
        print("Mode dry-run: tidak ada data yang di-upload.")
    elif not upload:
        print("--no-upload: data tidak dikirim ke Supabase.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
