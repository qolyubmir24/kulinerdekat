// Jadwal buka terstruktur → baris mingguan untuk halaman detail (PRD F5).
// Struktur `hours` berasal dari DATABASE.md §7.3.

export interface HoursRule {
  days: number[];
  open: string;
  close: string;
}

export interface PlaceHours {
  raw: string;
  rules: HoursRule[];
}

export const DAY_LABELS = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;

export interface DaySchedule {
  day: number;
  label: string;
  ranges: string[];
}

/** "08:00" → "08.00" (gaya waktu Indonesia). */
export function formatClock(value: string): string {
  return value.replace(":", ".");
}

/** Satu baris per hari; hari tanpa rule = tutup (ranges kosong). */
export function buildWeeklySchedule(
  hours: PlaceHours | null
): DaySchedule[] {
  return DAY_LABELS.map((label, index) => {
    const day = index + 1;
    const ranges = (hours?.rules ?? [])
      .filter((rule) => rule.days.includes(day))
      .map((rule) => `${formatClock(rule.open)}–${formatClock(rule.close)}`)
      .sort();
    return { day, label, ranges };
  });
}

/** Ringkasan satu baris, mis. "08.00–22.00" atau "Tutup". */
export function summarizeDay(schedule: DaySchedule): string {
  return schedule.ranges.length > 0 ? schedule.ranges.join(", ") : "Tutup";
}
