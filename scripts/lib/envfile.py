"""Pembacaan .env.local sederhana tanpa dependency tambahan.

Skrip Python (ingest/analisis) tidak membaca env otomatis seperti Next.js,
jadi file ini menyediakan loader minimal: baris `KEY=VALUE`, komentar `#`,
nilai boleh dikutip, dan tidak menimpa env yang sudah ada.
"""

from __future__ import annotations

import os
from pathlib import Path


def load_env(*paths: str | Path) -> None:
    """Muat variabel dari file env pertama yang ada (default `.env.local`, `.env`)."""
    candidates = paths or (".env.local", ".env")
    for candidate in candidates:
        path = Path(candidate)
        if not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key:
                os.environ.setdefault(key, value)
        return


def require_env(*names: str) -> dict[str, str]:
    """Ambil env wajib; lempar pesan jelas bila ada yang kosong."""
    values: dict[str, str] = {}
    missing: list[str] = []
    for name in names:
        value = os.environ.get(name, "").strip()
        if not value:
            missing.append(name)
        else:
            values[name] = value
    if missing:
        raise SystemExit(
            "Env belum diisi: " + ", ".join(missing) + ". Salin .env.example ke .env.local."
        )
    return values
