import { describe, expect, it } from "vitest";
import {
  formatDistanceMeters,
  formatNumber,
  formatRadiusLabel,
} from "@/lib/geo/format";

// Kasus wajib AGENTS.md §11: < 1000 → "212 m", ≥ 1000 → "1,2 km"
describe("formatDistanceMeters", () => {
  it("di bawah 1 km memakai meter", () => {
    expect(formatDistanceMeters(212)).toBe("212 m");
    expect(formatDistanceMeters(999)).toBe("999 m");
  });

  it("1 km ke atas memakai km dengan koma desimal", () => {
    expect(formatDistanceMeters(1200)).toBe("1,2 km");
    expect(formatDistanceMeters(1000)).toBe("1 km");
    expect(formatDistanceMeters(5000)).toBe("5 km");
  });
});

describe("formatRadiusLabel", () => {
  it("sama dengan formatDistanceMeters", () => {
    expect(formatRadiusLabel(800)).toBe("800 m");
    expect(formatRadiusLabel(1000)).toBe("1 km");
  });
});

describe("formatNumber", () => {
  it("memakai titik sebagai pemisah ribuan dan koma desimal", () => {
    expect(formatNumber(18432)).toBe("18.432");
    expect(formatNumber(4.6)).toBe("4,6");
  });
});
