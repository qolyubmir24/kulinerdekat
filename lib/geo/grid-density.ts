import type { GridThresholds } from "@/lib/api/grid";
import { BBOX, type BBox } from "@/lib/config";

export function gridDensityLevel(count: number, thresholds: GridThresholds) {
  if (count <= thresholds.p10) return 1;
  if (count <= thresholds.p25) return 2;
  if (count >= thresholds.p90) return 5;
  if (count <= thresholds.p75) return 3;
  return 4;
}

export function gridDensityRanges({ p10, p25, p75, p90 }: GridThresholds) {
  const endOfExtremeQuiet = Math.floor(p10);
  const endOfQuiet = Math.floor(p25);
  const endOfNormal = Math.floor(p75);
  const startOfHotspot = Math.max(endOfQuiet + 1, Math.ceil(p90));

  return [
    { min: 0, max: endOfExtremeQuiet },
    { min: endOfExtremeQuiet + 1, max: endOfQuiet },
    { min: endOfQuiet + 1, max: Math.min(endOfNormal, startOfHotspot - 1) },
    { min: Math.max(endOfQuiet, endOfNormal) + 1, max: startOfHotspot - 1 },
    { min: startOfHotspot, max: null },
  ];
}

export function gridViewportBbox(viewport: { [K in keyof BBox]: number }):
  string | null {
  const minLng = Math.max(viewport.minLng, BBOX.minLng);
  const minLat = Math.max(viewport.minLat, BBOX.minLat);
  const maxLng = Math.min(viewport.maxLng, BBOX.maxLng);
  const maxLat = Math.min(viewport.maxLat, BBOX.maxLat);
  if (minLng >= maxLng || minLat >= maxLat) return null;

  // Bulatkan ke luar agar sel di tepi viewport tidak hilang dari query.
  const precision = 10_000;
  return [
    Math.floor(minLng * precision),
    Math.floor(minLat * precision),
    Math.ceil(maxLng * precision),
    Math.ceil(maxLat * precision),
  ]
    .map((value) => (value / precision).toFixed(4))
    .join(",");
}
