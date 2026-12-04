import { describe, expect, it } from "vitest";

import {
  mapPlaceDetailRow,
  parsePlaceHours,
  type PlaceDetailRow,
} from "@/lib/api/place-detail";
import {
  buildSearchQuery,
  mapSearchRow,
  type SearchPlaceRow,
} from "@/lib/api/search";
import {
  placeDetailQuerySchema,
  placeIdSchema,
  placeSearchSchema,
} from "@/lib/validation/places";

describe("placeSearchSchema", () => {
  it("menerima bbox tanpa q dan mengisi default", () => {
    const parsed = placeSearchSchema.parse({
      bbox: "110.34,-7.82,110.40,-7.78",
    });
    expect(parsed.bbox).toEqual({
      minLng: 110.34,
      minLat: -7.82,
      maxLng: 110.4,
      maxLat: -7.78,
    });
    expect(parsed.q).toBeUndefined();
    expect(parsed.sort).toBe("relevance");
    expect(parsed.limit).toBe(20);
    expect(parsed.offset).toBe(0);
  });

  it("menolak tanpa q maupun bbox", () => {
    expect(placeSearchSchema.safeParse({}).success).toBe(false);
    expect(placeSearchSchema.safeParse({ q: "" }).success).toBe(false);
  });

  it("menolak q kurang dari 2 karakter", () => {
    expect(placeSearchSchema.safeParse({ q: "n" }).success).toBe(false);
    expect(placeSearchSchema.safeParse({ q: "na" }).success).toBe(true);
  });

  it("memperlakukan q kosong sebagai tidak dikirim bila bbox ada", () => {
    const parsed = placeSearchSchema.parse({
      q: "  ",
      bbox: "110.34,-7.82,110.40,-7.78",
    });
    expect(parsed.q).toBeUndefined();
  });

  it("menolak bbox dengan format/urutan salah", () => {
    expect(placeSearchSchema.safeParse({ bbox: "1,2,3" }).success).toBe(false);
    expect(placeSearchSchema.safeParse({ bbox: "a,b,c,d" }).success).toBe(
      false,
    );
    expect(
      placeSearchSchema.safeParse({ bbox: "110.4,-7.78,110.34,-7.82" }).success,
    ).toBe(false);
    expect(
      placeSearchSchema.safeParse({ bbox: "110.34,-7.82,110.4,91" }).success,
    ).toBe(false);
  });

  it("memvalidasi kategori, sort, dan limit", () => {
    const parsed = placeSearchSchema.parse({
      q: "nasi",
      categories: "kafe,restoran",
      sort: "rating",
      limit: "5",
    });
    expect(parsed.categories).toEqual(["kafe", "restoran"]);
    expect(parsed.sort).toBe("rating");
    expect(parsed.limit).toBe(5);
    expect(
      placeSearchSchema.safeParse({ q: "nasi", categories: "pizza" }).success,
    ).toBe(false);
    expect(
      placeSearchSchema.safeParse({ q: "nasi", sort: "jarak" }).success,
    ).toBe(false);
    expect(
      placeSearchSchema.safeParse({ q: "nasi", limit: "51" }).success,
    ).toBe(false);
  });
});

describe("placeDetailQuerySchema", () => {
  it("menerima lat/lng bersama", () => {
    const parsed = placeDetailQuerySchema.parse({
      lat: "-7.7956",
      lng: "110.3695",
    });
    expect(parsed).toEqual({ lat: -7.7956, lng: 110.3695 });
  });

  it("mengizinkan keduanya absen", () => {
    expect(placeDetailQuerySchema.parse({})).toEqual({
      lat: undefined,
      lng: undefined,
    });
  });

  it("memperlakukan string kosong sebagai absen", () => {
    expect(placeDetailQuerySchema.parse({ lat: "", lng: "" })).toEqual({
      lat: undefined,
      lng: undefined,
    });
  });

  it("menolak lat/lng tidak berpasangan atau di luar batas", () => {
    expect(placeDetailQuerySchema.safeParse({ lat: "-7.79" }).success).toBe(
      false,
    );
    expect(placeDetailQuerySchema.safeParse({ lng: "110.36" }).success).toBe(
      false,
    );
    expect(
      placeDetailQuerySchema.safeParse({ lat: "91", lng: "110.36" }).success,
    ).toBe(false);
  });
});

describe("placeIdSchema", () => {
  it("menerima UUID dan menolak selainnya", () => {
    expect(
      placeIdSchema.safeParse("0f9d2c1e-6b0a-4c7e-9a51-2f7b7d0f4a11").success,
    ).toBe(true);
    expect(placeIdSchema.safeParse("bukan-uuid").success).toBe(false);
  });
});

const searchRow: SearchPlaceRow = {
  id: "id-1",
  name: "Nasi Goreng Sagan",
  category_slug: "restoran",
  category_label: "Restoran",
  address: "Jl. Sagan I No. 3",
  lat: -7.7908,
  lng: 110.3741,
  rating_avg: 4.8,
  rating_count: 9,
  hours_raw: "Mo-Su 08:00-22:00",
  is_open_now: true,
  price_level: 2,
  total_count: 3,
};

describe("mapSearchRow", () => {
  it("membentuk DTO tanpa kolom internal", () => {
    expect(mapSearchRow(searchRow)).toEqual({
      id: "id-1",
      name: "Nasi Goreng Sagan",
      category: { slug: "restoran", label: "Restoran" },
      address: "Jl. Sagan I No. 3",
      lat: -7.7908,
      lng: 110.3741,
      rating: { avg: 4.8, count: 9 },
      is_open_now: true,
      price_level: 2,
    });
  });
});

describe("buildSearchQuery", () => {
  it("menulis q, bbox, dan filter ke query string", () => {
    const query = placeSearchSchema.parse({
      q: "nasi",
      bbox: "110.34,-7.82,110.40,-7.78",
      categories: "kafe",
      open_only: "true",
      sort: "rating",
      limit: "3",
    });
    const params = new URLSearchParams(buildSearchQuery(query));
    expect(params.get("q")).toBe("nasi");
    expect(params.get("bbox")).toBe("110.34,-7.82,110.4,-7.78");
    expect(params.get("categories")).toBe("kafe");
    expect(params.get("open_only")).toBe("true");
    expect(params.get("sort")).toBe("rating");
    expect(params.get("limit")).toBe("3");
  });

  it("tidak menulis q/bbox bila absen", () => {
    const query = placeSearchSchema.parse({
      bbox: "110.34,-7.82,110.40,-7.78",
    });
    const params = new URLSearchParams(buildSearchQuery(query));
    expect(params.has("q")).toBe(false);
    expect(params.has("categories")).toBe(false);
  });
});

describe("parsePlaceHours", () => {
  it("menerima bentuk valid", () => {
    expect(
      parsePlaceHours({
        raw: "Mo-Su 08:00-22:00",
        rules: [{ days: [1, 2, 3, 4, 5, 6, 7], open: "08:00", close: "22:00" }],
      }),
    ).toEqual({
      raw: "Mo-Su 08:00-22:00",
      rules: [{ days: [1, 2, 3, 4, 5, 6, 7], open: "08:00", close: "22:00" }],
    });
  });

  it("menolak bentuk rusak", () => {
    expect(parsePlaceHours(null)).toBeNull();
    expect(parsePlaceHours({ rules: "x" })).toBeNull();
    expect(
      parsePlaceHours({
        raw: "x",
        rules: [{ days: [0], open: "8:00", close: "22:00" }],
      }),
    ).toBeNull();
  });
});

const detailRow: PlaceDetailRow = {
  id: "id-1",
  name: "Kopi Klotok",
  category_slug: "kafe",
  address: "Jl. Kaliurang KM 5",
  lat: -7.7502,
  lng: 110.3861,
  phone: "+62 811 000 000",
  website: "https://contoh.id",
  hours: {
    raw: "Mo-Su 08:00-22:00",
    rules: [{ days: [1, 2, 3, 4, 5, 6, 7], open: "08:00", close: "22:00" }],
  },
  hours_raw: "Mo-Su 08:00-22:00",
  rating_avg: 4.6,
  rating_count: 18,
  price_level: 2,
  source: "overture",
  source_id: "08f19c",
  created_at: "2026-11-20T02:11:00Z",
  categories: { label: "Kafe" },
};

describe("mapPlaceDetailRow", () => {
  it("membentuk DTO detail lengkap", () => {
    const detail = mapPlaceDetailRow(detailRow, {
      isOpenNow: true,
      distanceM: 1234.56,
      isFavorite: false,
    });
    expect(detail.category).toEqual({ slug: "kafe", label: "Kafe" });
    expect(detail.hours?.rules).toHaveLength(1);
    expect(detail.distance_m).toBe(1235);
    expect(detail.source).toEqual({ name: "overture", id: "08f19c" });
    expect(detail.is_favorite).toBe(false);
  });

  it("mendukung relasi kategori berbentuk array & fallback label", () => {
    expect(
      mapPlaceDetailRow(
        { ...detailRow, categories: [{ label: "Kafe" }] },
        { isOpenNow: null, distanceM: null, isFavorite: false },
      ).category.label,
    ).toBe("Kafe");
    expect(
      mapPlaceDetailRow(
        { ...detailRow, categories: null },
        { isOpenNow: null, distanceM: null, isFavorite: false },
      ).category.label,
    ).toBe("Kafe");
  });
});
