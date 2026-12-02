import type { GridThresholds } from "@/lib/api/grid";
import { BBOX, type BBox } from "@/lib/config";

export function gridDensityLevel(count: number, thresholds: GridThresholds) {
  if (count <= thresholds.p10) return 1;
  if (count <= thresholds.p25) return 2;
  if (count >= thresholds.p90) return 5;
  if (count <= thresholds.p75) return 3;
  return 4;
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
