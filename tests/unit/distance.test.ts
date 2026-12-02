import { describe, expect, it } from "vitest";

import { haversineMeters } from "@/lib/geo/distance";

describe("haversineMeters", () => {
  it("nol untuk titik yang sama", () => {
    expect(
      haversineMeters(
        { lat: -7.7956, lng: 110.3695 },
        { lat: -7.7956, lng: 110.3695 }
      )
    ).toBe(0);
  });

  it("satu derajat lintang ≈ 111,2 km", () => {
    const distance = haversineMeters(
      { lat: -7.7956, lng: 110.3695 },
      { lat: -6.7956, lng: 110.3695 }
    );
    expect(distance).toBeGreaterThan(110_000);
    expect(distance).toBeLessThan(112_500);
  });

  it("simetris", () => {
    const a = { lat: -7.7956, lng: 110.3695 };
    const b = { lat: -7.7502, lng: 110.3861 };
    expect(haversineMeters(a, b)).toBeCloseTo(haversineMeters(b, a), 6);
  });
});
