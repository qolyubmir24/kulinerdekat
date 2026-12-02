"""Jalankan analisis PostGIS dari koneksi DATABASE_URL."""

import sys
from pathlib import Path

import psycopg

from scripts.lib.envfile import load_env, require_env


def main() -> int:
    load_env()
    database_url = require_env("DATABASE_URL")["DATABASE_URL"]

    sql = Path(__file__).with_suffix(".sql").read_text(encoding="utf-8")
    try:
        with psycopg.connect(database_url, connect_timeout=10) as connection:
            (run_id,) = connection.execute(sql).fetchone()
            status, places, hotspots, quiet, clusters, error = connection.execute(
                """select status, total_places, hotspot_cells, quiet_cells, clusters, error
                   from public.analysis_runs where id = %s""",
                (run_id,),
            ).fetchone()
    except psycopg.OperationalError:
        print("Koneksi atau eksekusi terputus. Periksa DATABASE_URL dan koneksi.", file=sys.stderr)
        return 1
    except psycopg.Error as error:
        print(f"Analisis gagal dijalankan (SQLSTATE {error.sqlstate or 'tidak tersedia'}).", file=sys.stderr)
        return 1

    if status != "success":
        print(f"Run {run_id} gagal: {error}", file=sys.stderr)
        return 1

    print(
        f"Run {run_id} berhasil. {places} POI, {hotspots} sel hotspot, "
        f"{quiet} sel sepi, {clusters} klaster."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
