"""Pemetaan kategori Overture/OSM -> 7 slug KulinerDekat.

Kontrak: DATABASE.md §7.2. Urutan aturan penting: `cepat_saji` dan `kafe`
dievaluasi sebelum `restoran`, karena banyak nilai gabungan seperti
`cafe_restaurant` atau `fast_food_restaurant`.
"""

from __future__ import annotations

# Urutan evaluasi = urutan tuple di daftar ini (pertama menang).
CATEGORY_RULES: tuple[tuple[tuple[str, ...], str], ...] = (
    (("coffee", "cafe", "tea_room", "juice", "smoothie", "bubble_tea"), "kafe"),
    (("fast_food", "burger", "pizza", "fried_chicken", "sandwich"), "cepat_saji"),
    (
        (
            "bakery",
            "cake",
            "dessert",
            "ice_cream",
            "donut",
            "cupcake",
            "gelato",
            "frozen_yogurt",
            "chocolat",
            "candy",
            "pastry",
            "confectionery",
        ),
        "toko_kue",
    ),
    (("food_court", "food_hall"), "food_court"),
    (("warung", "food_stall", "street_food", "food_truck"), "warung"),
    (
        (
            "restaurant",
            "eatery",
            "diner",
            "steakhouse",
            "delicatessen",
            "salad_bar",
            "food_and_drink",
        ),
        "restoran",
    ),
)

FALLBACK_SLUG = "lainnya"


def map_category(raw: str | None) -> str:
    """Kembalikan salah satu dari 7 slug kategori untuk `category_raw`.

    Case-insensitive dan toleran terhadap spasi/tanda hubung. Nilai kosong
    atau tak dikenal jatuh ke `lainnya` (bukan error).
    """
    if not raw:
        return FALLBACK_SLUG

    value = raw.strip().lower().replace("-", "_").replace(" ", "_")
    if not value:
        return FALLBACK_SLUG

    for patterns, slug in CATEGORY_RULES:
        if any(pattern in value for pattern in patterns):
            return slug

    return FALLBACK_SLUG
