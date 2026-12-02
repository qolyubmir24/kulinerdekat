import { describe, expect, it } from "vitest";

import {
  buildWeeklySchedule,
  formatClock,
  summarizeDay,
  type PlaceHours,
} from "@/lib/hours/schedule";

const everyday: PlaceHours = {
  raw: "Mo-Su 08:00-22:00",
  rules: [{ days: [1, 2, 3, 4, 5, 6, 7], open: "08:00", close: "22:00" }],
};

describe("buildWeeklySchedule", () => {
  it("mengisi ketujuh hari", () => {
    const schedule = buildWeeklySchedule(everyday);
    expect(schedule).toHaveLength(7);
    expect(schedule[0]).toEqual({
      day: 1,
      label: "Senin",
      ranges: ["08.00–22.00"],
    });
    expect(schedule[6].label).toBe("Minggu");
    expect(schedule[6].ranges).toEqual(["08.00–22.00"]);
  });

  it("mendukung beberapa rule per hari dan mengurutkannya", () => {
    const hours: PlaceHours = {
      raw: "Mo-Sa 10:00-14:00,17:00-22:00",
      rules: [
        { days: [1, 2, 3, 4, 5, 6], open: "17:00", close: "22:00" },
        { days: [1, 2, 3, 4, 5, 6], open: "10:00", close: "14:00" },
      ],
    };
    const schedule = buildWeeklySchedule(hours);
    expect(schedule[0].ranges).toEqual(["10.00–14.00", "17.00–22.00"]);
    expect(schedule[6].ranges).toEqual([]);
  });

  it("tanpa hours = semua hari tutup", () => {
    const schedule = buildWeeklySchedule(null);
    expect(schedule.every((day) => day.ranges.length === 0)).toBe(true);
    expect(summarizeDay(schedule[0])).toBe("Tutup");
  });
});

describe("formatClock", () => {
  it("mengganti titik dua dengan titik", () => {
    expect(formatClock("08:00")).toBe("08.00");
    expect(formatClock("23:59")).toBe("23.59");
  });
});
