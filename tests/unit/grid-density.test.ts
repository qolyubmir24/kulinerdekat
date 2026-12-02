import { describe, expect, it } from "vitest";

import {
  gridDensityLevel,
  gridDensityRanges,
  gridViewportBbox,
} from "@/lib/geo/grid-density";

describe("gridDensityLevel", () => {
  it("memakai lima rentang dan memasukkan nilai P90 ke warna hotspot", () => {
    const thresholds = { p10: 0, p25: 1, p75: 7, p90: 12 };
    expect(
      [0, 1, 7, 8, 12].map((count) => gridDensityLevel(count, thresholds)),
    ).toEqual([1, 2, 3, 4, 5]);
  });

  it("mempertahankan warna paling sepi saat beberapa persentil sama", () => {
    expect(gridDensityLevel(0, { p10: 0, p25: 0, p75: 0, p90: 0 })).toBe(1);
  });
});

describe("gridViewportBbox", () => {
  it("membatasi query pada wilayah studi dan membulatkan tepi keluar", () => {
    expect(
      gridViewportBbox({
        minLng: 110,
        minLat: -7.85001,
        maxLng: 110.40121,
        maxLat: -7,
      }),
    ).toBe("110.3000,-7.8501,110.4013,-7.6500");
  });

  it("tidak menghasilkan bbox di luar cakupan", () => {
    expect(
      gridViewportBbox({ minLng: 111, minLat: -8, maxLng: 112, maxLat: -7 }),
    ).toBeNull();
  });
});

describe("gridDensityRanges", () => {
  it.each([
    { p10: 0, p25: 1, p75: 7, p90: 12 },
    { p10: 0, p25: 0, p75: 3, p90: 11 },
    { p10: 1.5, p25: 3.25, p75: 5, p90: 5 },
    { p10: 0, p25: 0, p75: 0, p90: 0 },
  ])("memberi rentang yang sama dengan warna grid untuk %j", (thresholds) => {
    const ranges = gridDensityRanges(thresholds);
    for (let count = 0; count <= 20; count += 1) {
      const matching = ranges.flatMap(({ min, max }, index) =>
        count >= min && (max === null || count <= max) ? [index + 1] : [],
      );
      expect(matching).toEqual([gridDensityLevel(count, thresholds)]);
    }
  });
});
