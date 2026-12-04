"""Buat sidik jari dataset dan hasil analisis untuk membandingkan dua impor."""

import hashlib
import json

import psycopg
from psycopg.conninfo import conninfo_to_dict

from scripts.lib.envfile import require_env

QUERIES = {
    "places": """
        select source, source_id, name, category_slug, category_raw,
               address, lat, lng, phone, website, confidence, hours_raw, is_active
        from public.places order by source, source_id
    """,
    "grid": """
        select to_jsonb(g) - 'run_id'
        from public.grid_cells g where run_id = public.latest_run_id()
        order by cell_key
    """,
    "clusters": """
        select to_jsonb(h) - array['run_id', 'created_at']
        from public.hotspot_clusters h where run_id = public.latest_run_id()
        order by cluster_id
    """,
}


def main() -> None:
    url = require_env("DATABASE_URL")["DATABASE_URL"]
    settings = conninfo_to_dict(url)
    if settings.get("host") not in {"127.0.0.1", "localhost", "::1"}:
        raise SystemExit("Pemeriksaan reproduksi memerlukan database lokal.")

    output = {}
    with psycopg.connect(url, connect_timeout=8) as database:
        for name, sql in QUERIES.items():
            rows = database.execute(sql).fetchall()
            if not rows:
                raise SystemExit(f"Dataset {name} kosong.")
            payload = json.dumps(rows, sort_keys=True, default=str, ensure_ascii=False)
            output[name] = {
                "rows": len(rows),
                "sha256": hashlib.sha256(payload.encode("utf-8")).hexdigest(),
            }
    print(json.dumps(output, sort_keys=True, indent=2))


if __name__ == "__main__":
    main()
