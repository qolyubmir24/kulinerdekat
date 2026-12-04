import { afterEach, describe, expect, it, vi } from "vitest";

import { buildNearbyQuery, fetchNearbyWithAutoRadius } from "@/lib/api/nearby";
import { nearbyQuerySchema } from "@/lib/validation/places";

describe("radius otomatis pada Terdekat", () => {
  const query = nearbyQuerySchema.parse({ lat: "-7.7956", lng: "110.3695" });
  const reply = (total: number) => Response.json({ data: [], meta: { total } });

  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [[5], [1000]],
    [
      [2, 7],
      [1000, 2000],
    ],
    [
      [0, 0, 0, 0],
      [1000, 2000, 4000, 5000],
    ],
  ])(
    "memperluas hanya bila perlu hingga batas proyek",
    async (totals, expected) => {
      const fetch = vi.fn<typeof globalThis.fetch>();
      for (const total of totals) fetch.mockResolvedValueOnce(reply(total));
      vi.stubGlobal("fetch", fetch);
      await fetchNearbyWithAutoRadius(query);
      const radii = fetch.mock.calls.map(([url]) =>
        Number(
          new URL(String(url), "https://kuliner.example").searchParams.get(
            "radius",
          ),
        ),
      );
      expect(radii).toEqual(expected);
    },
  );

  it("tidak memperluas ketika request gagal", async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetch);
    await expect(fetchNearbyWithAutoRadius(query)).rejects.toThrow(
      "Gagal memuat",
    );
    expect(fetch).toHaveBeenCalledOnce();
  });
});

describe("nearbyQuerySchema", () => {
  it("mengisi default saat hanya lat/lng dikirim", () => {
    const parsed = nearbyQuerySchema.parse({ lat: "-7.7956", lng: "110.3695" });
    expect(parsed).toEqual({
      lat: -7.7956,
      lng: 110.3695,
      radius: 1000,
      categories: [],
      open_only: false,
      limit: 20,
      offset: 0,
    });
  });

  it("memecah categories csv dan memvalidasi slug", () => {
    const parsed = nearbyQuerySchema.parse({
      lat: "-7.79",
      lng: "110.36",
      categories: "kafe, restoran",
      open_only: "true",
      radius: "800",
      limit: "5",
    });
    expect(parsed.categories).toEqual(["kafe", "restoran"]);
    expect(parsed.open_only).toBe(true);
    expect(parsed.radius).toBe(800);
    expect(parsed.limit).toBe(5);
  });

  it("menolak kategori tak dikenal", () => {
    const result = nearbyQuerySchema.safeParse({
      lat: "-7.79",
      lng: "110.36",
      categories: "kafe,pizza",
    });
    expect(result.success).toBe(false);
  });

  it("menolak koordinat dan radius di luar batas", () => {
    expect(
      nearbyQuerySchema.safeParse({ lat: "91", lng: "110.36" }).success,
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "181" }).success,
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({
        lat: "-7.79",
        lng: "110.36",
        radius: "100",
      }).success,
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({
        lat: "-7.79",
        lng: "110.36",
        radius: "5001",
      }).success,
    ).toBe(false);
  });

  it.each(["", "  "])("menolak koordinat kosong %j", (empty) => {
    expect(
      nearbyQuerySchema.safeParse({ lat: empty, lng: "110.37" }).success,
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: empty }).success,
    ).toBe(false);
    expect(nearbyQuerySchema.safeParse({ lat: "0", lng: "0" }).success).toBe(
      true,
    );
  });

  it("mewajibkan lat dan lng", () => {
    expect(nearbyQuerySchema.safeParse({ lng: "110.36" }).success).toBe(false);
    expect(nearbyQuerySchema.safeParse({ lat: "-7.79" }).success).toBe(false);
  });

  it("membatasi limit 1..50", () => {
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "110.36", limit: "0" })
        .success,
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "110.36", limit: "51" })
        .success,
    ).toBe(false);
  });
});

describe("buildNearbyQuery", () => {
  it("menyusun query string sesuai kontrak API", () => {
    const query = nearbyQuerySchema.parse({
      lat: "-7.7956",
      lng: "110.3695",
      radius: "800",
      categories: "kafe,restoran",
      open_only: "true",
      limit: "2",
    });
    const params = new URLSearchParams(buildNearbyQuery(query));
    expect(params.get("lat")).toBe("-7.7956");
    expect(params.get("radius")).toBe("800");
    expect(params.get("categories")).toBe("kafe,restoran");
    expect(params.get("open_only")).toBe("true");
    expect(params.get("limit")).toBe("2");
  });

  it("tidak mengirim categories bila kosong", () => {
    const query = nearbyQuerySchema.parse({ lat: "-7.79", lng: "110.36" });
    expect(buildNearbyQuery(query)).not.toContain("categories");
  });
});
