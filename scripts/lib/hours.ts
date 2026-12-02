/**
 * Normalisasi `opening_hours` -> jsonb rules (DATABASE.md §7.3).
 *
 * `is_open_now` di database mengharapkan:
 *   { "rules": [{ "days": [1..7], "open": "HH:MM", "close": "HH:MM" }], "raw": "..." }
 *
 * Catatan:
 * - `opening_hours` mengevaluasi jam di zona waktu proses, jadi TZ dipaksa WIB.
 * - Aturan libur nasional (`PH`/`SH`) dibuang karena library tidak memuat
 *   kalender hari libur Indonesia; lebih baik jadwal rutin tetap tersimpan.
 * - Interval yang melewati tengah malam otomatis menjadi dua rule (hari ini
 *   sampai 23:59 + hari berikutnya mulai 00:00), sesuai kontrak is_open_now.
 */

import OpeningHours from "opening_hours";

// `opening_hours` mengevaluasi jam di zona waktu proses; paksa WIB agar hasil
// sama di mesin lokal maupun CI (UTC).
process.env.TZ = "Asia/Jakarta";

export type HoursRule = { days: number[]; open: string; close: string };
export type NormalizedHours = { rules: HoursRule[]; raw: string };

const DAY_MS = 86_400_000;
// Senin, minggu contoh tanpa libur nasional.
const SAMPLE_WEEK_START = Date.parse("2030-01-07T00:00:00+07:00");

function stripHolidayClauses(raw: string): string {
  const clauses: string[] = [];

  for (const clause of raw.split(";")) {
    if (!/\b(PH|SH)\b/i.test(clause)) {
      clauses.push(clause);
      continue;
    }

    // "Mo-Su,PH 07:00-22:00" -> "Mo-Su 07:00-22:00"
    const withoutHoliday = clause
      .replace(/,\s*(PH|SH)\b/gi, "")
      .replace(/\b(PH|SH)\s*,\s*/gi, "")
      .replace(/\b(PH|SH)\b/gi, "")
      .trim();

    // Klausa murni libur ("PH closed") dibuang, bukan dianggap selalu tutup.
    if (/\d/.test(withoutHoliday)) clauses.push(withoutHoliday);
  }

  return clauses.join(";").trim();
}

function minutesToHHMM(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function normalizeHours(raw: string | null | undefined): NormalizedHours | null {
  if (!raw) return null;

  const cleaned = stripHolidayClauses(raw);
  if (!cleaned) return null;

  let parser: OpeningHours;
  try {
    parser = new OpeningHours(cleaned, { address: { country_code: "id" } });
  } catch {
    return null;
  }

  const grouped = new Map<string, Set<number>>();
  try {
    for (let index = 0; index < 7; index += 1) {
      const start = SAMPLE_WEEK_START + index * DAY_MS;
      const end = start + DAY_MS;

      for (const [from, to, unknown] of parser.getOpenIntervals(
        new Date(start),
        new Date(end),
      )) {
        if (unknown) continue;

        const intervalStart = Math.max(from.getTime(), start);
        const intervalEnd = Math.min(to.getTime(), end);
        if (intervalEnd <= intervalStart) continue;

        const open = minutesToHHMM(Math.round((intervalStart - start) / 60_000));
        const closeMinutes = Math.round((intervalEnd - start) / 60_000);
        const close = closeMinutes >= 1440 ? "23:59" : minutesToHHMM(closeMinutes);

        const key = `${open}-${close}`;
        const days = grouped.get(key) ?? new Set<number>();
        days.add(index + 1);
        grouped.set(key, days);
      }
    }
  } catch {
    return null;
  }

  if (grouped.size === 0) {
    // Contoh: "closed" — valid, artinya selalu tutup.
    return { rules: [], raw };
  }

  const rules = [...grouped.entries()]
    .map(([key, days]) => {
      const [open, close] = key.split("-");
      return { days: [...days].sort((a, b) => a - b), open, close };
    })
    .sort((a, b) => a.days[0] - b.days[0] || a.open.localeCompare(b.open));

  return { rules, raw };
}
