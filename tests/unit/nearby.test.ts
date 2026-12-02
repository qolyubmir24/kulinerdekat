import { describe, expect, it } from "vitest";

import { buildNearbyQuery } from "@/lib/api/nearby";
import { nearbyQuerySchema } from "@/lib/validation/places";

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
      nearbyQuerySchema.safeParse({ lat: "91", lng: "110.36" }).success
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "181" }).success
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "110.36", radius: "100" })
        .success
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "110.36", radius: "5001" })
        .success
    ).toBe(false);
  });

  it("mewajibkan lat dan lng", () => {
    expect(nearbyQuerySchema.safeParse({ lng: "110.36" }).success).toBe(false);
    expect(nearbyQuerySchema.safeParse({ lat: "-7.79" }).success).toBe(false);
  });

  it("membatasi limit 1..50", () => {
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "110.36", limit: "0" })
        .success
    ).toBe(false);
    expect(
      nearbyQuerySchema.safeParse({ lat: "-7.79", lng: "110.36", limit: "51" })
        .success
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
