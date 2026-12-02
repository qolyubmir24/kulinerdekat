"""Unit test pemetaan kategori — DATABASE.md §7.2 (M1-02)."""

import pytest

from scripts.lib.categories import FALLBACK_SLUG, map_category


@pytest.mark.parametrize(
    "raw, expected",
    [
        # kafe
        ("coffee_shop", "kafe"),
        ("cafe", "kafe"),
        ("cafe_restaurant", "kafe"),
        ("COFFEE", "kafe"),
        ("tea_room", "kafe"),
        ("smoothie_juice_bar", "kafe"),
        ("coffee-shop", "kafe"),
        ("bubble_tea_shop", "kafe"),
        # cepat saji (prioritas sebelum restoran)
        ("fast_food_restaurant", "cepat_saji"),
        ("burger_restaurant", "cepat_saji"),
        ("pizza_restaurant", "cepat_saji"),
        ("fried_chicken", "cepat_saji"),
        ("sandwich_shop", "cepat_saji"),
        # toko kue
        ("bakery", "toko_kue"),
        ("cake_shop", "toko_kue"),
        ("cupcake_shop", "toko_kue"),
        ("ice_cream_shop", "toko_kue"),
        ("dessert_shop", "toko_kue"),
        ("bakery_restaurant", "toko_kue"),
        ("gelato_shop", "toko_kue"),
        ("frozen_yogurt_shop", "toko_kue"),
        ("chocolatier", "toko_kue"),
        ("candy_store", "toko_kue"),
        ("pastry", "toko_kue"),
        ("confectionery", "toko_kue"),
        # food court
        ("food_court", "food_court"),
        ("food_hall", "food_court"),
        # warung / street food
        ("warung", "warung"),
        ("street_food", "warung"),
        ("food_truck_stand", "warung"),
        # restoran
        ("restaurant", "restoran"),
        ("indonesian_restaurant", "restoran"),
        ("casual_eatery", "restoran"),
        ("diner", "restoran"),
        ("steakhouse", "restoran"),
        ("delicatessen", "restoran"),
        ("salad_bar", "restoran"),
        ("food_and_drink", "restoran"),
        # non-eatery (dibuang di query ingest, tetap fallback aman)
        ("bar", FALLBACK_SLUG),
        ("health_food_store", FALLBACK_SLUG),
        ("hotel", FALLBACK_SLUG),
        ("muslim_place_of_worship", FALLBACK_SLUG),
        (None, FALLBACK_SLUG),
        ("", FALLBACK_SLUG),
        ("   ", FALLBACK_SLUG),
        # toleransi spasi & kapital
        ("  Bakery  ", "toko_kue"),
    ],
)
def test_map_category(raw, expected):
    assert map_category(raw) == expected


def test_slug_fallback_konstan():
    assert FALLBACK_SLUG == "lainnya"
