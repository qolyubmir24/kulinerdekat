import { TIMEZONE } from "@/lib/config";

// Format angka Indonesia — AGENTS.md §5.6, §11.
// < 1000 m → "212 m"; ≥ 1000 m → "1,2 km" (koma desimal).
export function formatDistanceMeters(meters: number): string {
  if (Number.isNaN(meters)) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  const km = meters / 1000;
  const s = km.toLocaleString("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
  return `${s} km`;
}

/** Angka umum: 18432 → "18.432", 4.6 → "4,6". */
export function formatNumber(n: number, maxFractionDigits = 1): string {
  return n.toLocaleString("id-ID", {
    maximumFractionDigits: maxFractionDigits,
  });
}

/** Label radius untuk slider: 1000 → "1 km", 800 → "800 m". */
export function formatRadiusLabel(meters: number): string {
  return formatDistanceMeters(meters);
}

const analysisDateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIMEZONE,
});

export function formatAnalysisTime(timestamp: string): string {
  return `${analysisDateFormat.format(new Date(timestamp))} WIB`;
}

const relativeTimeFormat = new Intl.RelativeTimeFormat("id-ID", {
  numeric: "auto",
});
const relativeUnits = [
  ["year", 365 * 86_400],
  ["month", 30 * 86_400],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
] as const;

export function formatRelativeTime(timestamp: string, now: number): string {
  const secondsAgo = Math.floor((now - Date.parse(timestamp)) / 1000);
  for (const [unit, secondsPerUnit] of relativeUnits) {
    if (secondsAgo >= secondsPerUnit)
      return relativeTimeFormat.format(
        -Math.floor(secondsAgo / secondsPerUnit),
        unit,
      );
  }
  return "Baru saja";
}
