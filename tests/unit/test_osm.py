"""Unit test helper OSM — DATABASE.md §7.4 (M1-04)."""

from scripts.lib.osm import (
    build_overpass_query,
    osm_address,
    osm_category_raw,
    osm_phone,
    osm_website,
    parse_elements,
)


def test_kategori_amenity():
    for value in ("restaurant", "cafe", "fast_food", "food_court", "ice_cream"):
        assert osm_category_raw({"amenity": value}) == value


def test_kategori_shop():
    for value in ("bakery", "pastry", "confectionery"):
        assert osm_category_raw({"shop": value}) == value


def test_kategori_amenity_menang_atas_shop():
    assert osm_category_raw({"amenity": "cafe", "shop": "bakery"}) == "cafe"


def test_kategori_tidak_didukung():
    assert osm_category_raw({"amenity": "bar"}) is None
    assert osm_category_raw({"shop": "convenience"}) is None
    assert osm_category_raw({}) is None


def test_alamat_lengkap():
    tags = {"addr:street": "Jalan Malioboro", "addr:housenumber": "12", "addr:city": "Yogyakarta"}
    assert osm_address(tags) == "Jalan Malioboro 12, Yogyakarta"


def test_alamat_tanpa_nomor():
    assert osm_address({"addr:street": "Jalan Kaliurang"}) == "Jalan Kaliurang"


def test_alamat_fallback_full():
    assert osm_address({"addr:full": "Jl. Solo KM 8, Yogyakarta"}) == "Jl. Solo KM 8, Yogyakarta"


def test_alamat_kosong():
    assert osm_address({}) is None


def test_alamat_kota_saja():
    assert osm_address({"addr:city": "Sleman"}) == "Sleman"


def test_kontak():
    assert osm_phone({"phone": "0274-123", "contact:phone": "0812"}) == "0274-123"
    assert osm_phone({"contact:phone": "0812"}) == "0812"
    assert osm_phone({}) is None
    assert osm_website({"website": "https://a.id", "contact:website": "https://b.id"}) == "https://a.id"
    assert osm_website({"contact:website": "https://b.id"}) == "https://b.id"
    assert osm_website({}) is None


def test_query_memuat_bbox_dan_tag():
    query = build_overpass_query((110.3, -7.9, 110.5, -7.65), timeout=60)
    assert "(-7.9,110.3,-7.65,110.5)" in query
    assert "cafe|fast_food|food_court|ice_cream|restaurant" in query
    assert "bakery|confectionery|pastry" in query
    assert "out center tags" in query


def test_parse_node_dan_way():
    payload = {
        "elements": [
            {
                "type": "node",
                "id": 1,
                "lat": -7.79,
                "lon": 110.36,
                "tags": {"amenity": "cafe", "name": "Kopi Uji", "opening_hours": "07:00-22:00"},
            },
            {
                "type": "way",
                "id": 2,
                "center": {"lat": -7.80, "lon": 110.37},
                "tags": {"amenity": "restaurant", "name": "Warung Uji"},
            },
            {
                "type": "node",
                "id": 3,
                "lat": -7.81,
                "lon": 110.38,
                "tags": {"amenity": "cafe"},
            },
            {
                "type": "node",
                "id": 4,
                "lat": -7.82,
                "lon": 110.39,
                "tags": {"amenity": "bar", "name": "Bar Uji"},
            },
        ]
    }

    rows = list(parse_elements(payload))

    assert [row["source_id"] for row in rows] == ["node/1", "way/2"]
    assert rows[0]["name"] == "Kopi Uji"
    assert rows[0]["hours_raw"] == "07:00-22:00"
    assert rows[1]["lat"] == -7.80
    assert rows[1]["lng"] == 110.37
