#!/usr/bin/env python
"""Ingest OSM Overpass -> public.places (M1-04).

Dedupe dilakukan di database oleh `public.upsert_osm_places` (DATABASE.md §7.4):
POI lain dalam 30 m dengan similarity nama > 0.6 dilewati.

Contoh:
    python -m scripts.ingest_osm --dry-run
    python -m scripts.ingest_osm --limit 200 --dry-run
    python -m scripts.ingest_osm                 # upload penuh
"""

from __future__ import annotations

import argparse
import json
import os
import sys
import time
from collections import Counter
from pathlib import Path
from typing import Any, Sequence

import requests

from scripts.lib.categories import FALLBACK_SLUG, map_category
from scripts.lib.envfile import load_env, require_env
from scripts.lib.osm import build_overpass_query, parse_elements

BBOX = (110.30, -7.90, 110.50, -7.65)
ENDPOINTS = (
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
)
DEFAULT_BATCH = 500


def fetch_overpass(
    session: requests.Session,
    query: str,
    user_agent: str,
    endpoints: Sequence[str],
) -> tuple[str, dict[str, Any]]:
    """Coba endpoint berurutan; lempar error jelas bila semua gagal."""
    last_error = "tidak ada endpoint"
    for endpoint in endpoints:
        for attempt in range(2):
            try:
                response = session.post(
                    endpoint,
                    data={"data": query},
                    headers={"User-Agent": user_agent},
                    timeout=240,
                )
                if response.status_code == 200:
                    payload = response.json()
                    if "elements" not in payload:
                        raise RuntimeError(payload.get("remark", "respons tanpa elements"))
                    return endpoint, payload
                last_error = f"{endpoint} HTTP {response.status_code}: {response.text[:200]}"
            except (requests.RequestException, ValueError, RuntimeError) as exc:
                last_error = f"{endpoint}: {exc}"
            time.sleep(2 + attempt * 3)
    raise SystemExit(f"Gagal mengambil data Overpass. Terakhir: {last_error}")


def to_payload(row: dict[str, Any]) -> dict[str, Any]:
    return {
        **row,
        "category_slug": map_category(row["category_raw"]),
    }


def upload_batch(
    session: requests.Session,
    url: str,
    api_key: str,
    rows: list[dict[str, Any]],
    retries: int = 4,
) -> dict[str, int]:
    endpoint = f"{url}/rest/v1/rpc/upsert_osm_places"
    headers = {
        "apikey": api_key,
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    for attempt in range(retries + 1):
        response = session.post(endpoint, headers=headers, json={"p_rows": rows}, timeout=120)
        if response.status_code < 300:
            return response.json()
        if response.status_code in (429, 500, 502, 503, 504) and attempt < retries:
            time.sleep(2**attempt)
            continue
        raise RuntimeError(f"RPC gagal ({response.status_code}): {response.text[:300]}")
    raise RuntimeError("RPC gagal setelah retry")


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Ingest OSM Overpass ke public.places.")
    parser.add_argument("--limit", type=int, default=None, help="batasi jumlah elemen")
    parser.add_argument("--batch-size", type=int, default=DEFAULT_BATCH)
    parser.add_argument("--dry-run", action="store_true", help="ambil & petakan tanpa upload")
    parser.add_argument("--no-upload", action="store_true", help="lewati upload")
    parser.add_argument("--endpoint", action="append", help="endpoint Overpass (boleh berulang)")
    parser.add_argument("--output", type=Path, default=None, help="simpan payload JSON")
    snapshots = parser.add_mutually_exclusive_group()
    snapshots.add_argument("--read-snapshot", type=Path, help="impor JSON Overpass yang sudah direkam")
    snapshots.add_argument("--save-snapshot", type=Path, help="rekam JSON mentah dari Overpass")
    args = parser.parse_args(argv)

    if args.batch_size < 1:
        parser.error("--batch-size minimal 1")

    load_env()
    user_agent = (
        os.environ.get("NOMINATIM_USER_AGENT")
        or "KulinerDekat/1.0 (ingest data OSM)"
    )
    query = build_overpass_query(BBOX)
    endpoints = tuple(args.endpoint) if args.endpoint else ENDPOINTS
    session = requests.Session()

    print(f"Overpass bbox : {BBOX}")
    started = time.monotonic()
    if args.read_snapshot:
        payload = json.loads(args.read_snapshot.read_text(encoding="utf-8"))
        print(f"Snapshot      : {args.read_snapshot}")
    else:
        endpoint, payload = fetch_overpass(session, query, user_agent, endpoints)
        print(f"Endpoint      : {endpoint}")
        if args.save_snapshot:
            args.save_snapshot.parent.mkdir(parents=True, exist_ok=True)
            with args.save_snapshot.open("x", encoding="utf-8") as snapshot:
                json.dump(payload, snapshot, ensure_ascii=False)

    if not isinstance(payload, dict) or not isinstance(payload.get("elements"), list):
        parser.error("snapshot Overpass harus memiliki daftar elements")

    rows = [to_payload(row) for row in parse_elements(payload)]
    if args.limit:
        rows = rows[: args.limit]
    if not rows:
        print("Tidak ada elemen kuliner yang ditemukan.")
        return 1

    counts: Counter[str] = Counter(row["category_slug"] for row in rows)
    total = len(rows)
    coverage = {
        key: sum(1 for row in rows if row.get(key)) / total * 100
        for key in ("address", "phone", "website", "hours_raw")
    }
    print(f"Elemen OSM    : {total:,} ({time.monotonic() - started:.1f}s)")
    print(
        "  coverage    : "
        + " | ".join(f"{key} {value:.1f}%" for key, value in coverage.items())
    )
    for slug, count in counts.most_common():
        print(f"  {slug:11} {count:>6,}")
    print(f"  lainnya     : {counts.get(FALLBACK_SLUG, 0) / total * 100:.2f}%")

    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8"
        )
        print(f"Payload JSON  : {args.output}")

    if args.dry_run or args.no_upload:
        print("Tidak ada data yang di-upload.")
        return 0

    env = require_env("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY")
    url = env["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
    api_key = env["SUPABASE_SERVICE_ROLE_KEY"]

    stats = {"processed": 0, "duplicates": 0, "upserted": 0}
    for start in range(0, total, args.batch_size):
        batch = rows[start : start + args.batch_size]
        result = upload_batch(session, url, api_key, batch)
        for key in stats:
            stats[key] += int(result.get(key, 0))
        print(f"  RPC {min(start + args.batch_size, total):,}/{total:,}...", flush=True)

    print(
        f"\nSelesai: processed={stats['processed']:,}, "
        f"duplikat={stats['duplicates']:,}, upsert={stats['upserted']:,} "
        f"({time.monotonic() - started:.1f}s)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
