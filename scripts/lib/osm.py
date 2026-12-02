"""Helper murni untuk ingest OSM Overpass (M1-04).

Terpisah dari skrip jaringan agar bisa diuji tanpa memanggil Overpass.
"""

from __future__ import annotations

from typing import Any, Iterator

AMENITY_VALUES = frozenset(
    {"restaurant", "cafe", "fast_food", "food_court", "ice_cream"}
)
SHOP_VALUES = frozenset({"bakery", "pastry", "confectionery"})


def osm_category_raw(tags: dict[str, str]) -> str | None:
    """Nilai kategori mentah dari tag OSM (`amenity` diprioritaskan)."""
    amenity = tags.get("amenity")
    if amenity in AMENITY_VALUES:
        return amenity
    shop = tags.get("shop")
    if shop in SHOP_VALUES:
        return shop
    return None


def osm_address(tags: dict[str, str]) -> str | None:
    """Rangkai alamat dari tag `addr:*`; None bila tidak ada informasi."""
    line = " ".join(
        part
        for part in (tags.get("addr:street"), tags.get("addr:housenumber"))
        if part
    ).strip()
    if not line:
        line = (tags.get("addr:full") or "").strip()

    city = (tags.get("addr:city") or "").strip()
    if city and city.lower() not in line.lower():
        line = f"{line}, {city}" if line else city
    return line or None


def first_tag(tags: dict[str, str], *keys: str) -> str | None:
    for key in keys:
        value = (tags.get(key) or "").strip()
        if value:
            return value
    return None


def osm_phone(tags: dict[str, str]) -> str | None:
    return first_tag(tags, "phone", "contact:phone")


def osm_website(tags: dict[str, str]) -> str | None:
    return first_tag(tags, "website", "contact:website")


def build_overpass_query(
    bbox: tuple[float, float, float, float] = (110.30, -7.90, 110.50, -7.65),
    timeout: int = 180,
) -> str:
    """Query Overpass untuk venue kuliner di bbox (south,west,north,east)."""
    min_lng, min_lat, max_lng, max_lat = bbox
    area = f"{min_lat},{min_lng},{max_lat},{max_lng}"
    amenity = "|".join(sorted(AMENITY_VALUES))
    shop = "|".join(sorted(SHOP_VALUES))
    return f"""
[out:json][timeout:{timeout}];
(
  node["amenity"~"^({amenity})$"]({area});
  way["amenity"~"^({amenity})$"]({area});
  relation["amenity"~"^({amenity})$"]({area});
  node["shop"~"^({shop})$"]({area});
  way["shop"~"^({shop})$"]({area});
  relation["shop"~"^({shop})$"]({area});
);
out center tags;
"""


def parse_elements(payload: dict[str, Any]) -> Iterator[dict[str, Any]]:
    """Ubah elemen Overpass menjadi baris siap-kirim (tanpa kategori slug)."""
    for element in payload.get("elements", []):
        tags: dict[str, str] = element.get("tags") or {}
        name = (tags.get("name") or "").strip()
        raw = osm_category_raw(tags)
        if not name or raw is None:
            continue

        if element.get("type") == "node":
            lat, lng = element.get("lat"), element.get("lon")
        else:
            center = element.get("center") or {}
            lat, lng = center.get("lat"), center.get("lon")
        if lat is None or lng is None:
            continue

        yield {
            "source_id": f"{element.get('type')}/{element.get('id')}",
            "name": name[:200],
            "category_raw": raw,
            "address": osm_address(tags),
            "lat": float(lat),
            "lng": float(lng),
            "phone": osm_phone(tags),
            "website": osm_website(tags),
            "hours_raw": first_tag(tags, "opening_hours"),
        }
