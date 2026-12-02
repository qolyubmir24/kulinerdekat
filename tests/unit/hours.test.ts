/** Unit test normalisasi jam buka — DATABASE.md §7.3 (M1-05). */

import { describe, expect, it } from "vitest";

import { normalizeHours } from "@/scripts/lib/hours";

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 7];

describe("normalizeHours", () => {
  it("memetakan jadwal harian ke 7 hari", () => {
    const result = normalizeHours("Mo-Su 10:00-22:00");
    expect(result).toEqual({
      rules: [{ days: ALL_DAYS, open: "10:00", close: "22:00" }],
      raw: "Mo-Su 10:00-22:00",
    });
  });

  it("menganggap jam tanpa hari berlaku setiap hari", () => {
    const result = normalizeHours("07:00-21:00");
    expect(result?.rules).toEqual([{ days: ALL_DAYS, open: "07:00", close: "21:00" }]);
  });

  it("memisahkan aturan per kelompok hari", () => {
    const result = normalizeHours("Mo-Fr 08:00-17:00; Sa 08:00-12:00");
    expect(result?.rules).toEqual([
      { days: [1, 2, 3, 4, 5], open: "08:00", close: "17:00" },
      { days: [6], open: "08:00", close: "12:00" },
    ]);
  });

  it("menghormati hari tutup", () => {
    const result = normalizeHours("Mo-Sa 10:00-22:00; Su closed");
    expect(result?.rules).toEqual([
      { days: [1, 2, 3, 4, 5, 6], open: "10:00", close: "22:00" },
    ]);
  });

  it("memecah jam lewat tengah malam menjadi dua rule", () => {
    const result = normalizeHours("Mo-Su 18:00-02:00");
    expect(result?.rules).toEqual([
      { days: ALL_DAYS, open: "00:00", close: "02:00" },
      { days: ALL_DAYS, open: "18:00", close: "23:59" },
    ]);
  });

  it("menangani 24/7", () => {
    const result = normalizeHours("24/7");
    expect(result?.rules).toEqual([{ days: ALL_DAYS, open: "00:00", close: "23:59" }]);
  });

  it("membuang aturan hari libur yang tidak didukung library", () => {
    const result = normalizeHours("Mo-Su 09:00-24:00,00:00-02:00; PH closed");
    expect(result?.rules).toEqual([
      { days: ALL_DAYS, open: "00:00", close: "02:00" },
      { days: ALL_DAYS, open: "09:00", close: "23:59" },
    ]);
  });

  it("menghapus selektor PH di dalam daftar hari", () => {
    const result = normalizeHours("Mo-Su,PH 07:00-22:00");
    expect(result?.rules).toEqual([{ days: ALL_DAYS, open: "07:00", close: "22:00" }]);
  });

  it("mempertahankan raw asli", () => {
    const raw = "Mo-Fr 10:00-20:00";
    expect(normalizeHours(raw)?.raw).toBe(raw);
  });

  it("mengembalikan rules kosong untuk 'closed'", () => {
    expect(normalizeHours("closed")).toEqual({ rules: [], raw: "closed" });
  });

  it("mengembalikan null untuk input kosong atau tak bisa diparse", () => {
    expect(normalizeHours(null)).toBeNull();
    expect(normalizeHours("")).toBeNull();
    expect(normalizeHours("PH closed")).toBeNull();
    expect(normalizeHours("!! tidak jelas !!")).toBeNull();
  });
});
