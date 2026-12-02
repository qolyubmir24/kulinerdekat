import { z } from "zod";

import { gridRpcResultSchema } from "@/lib/validation/grid";

const GRID_PAGE_SIZE = 2500;
const polygon = z.object({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
});
const gridFeature = z.object({
  type: z.literal("Feature"),
  id: z.string(),
  geometry: polygon,
  properties: z.object({
    poi_count: z.number().int().nonnegative(),
    dominant_category: z.string().nullable(),
    class: z.enum(["hotspot", "normal", "quiet"]),
  }),
});
const gridPageSchema = gridRpcResultSchema.extend({
  data: gridRpcResultSchema.shape.data.extend({
    features: z.array(gridFeature),
  }),
});

export type GridPage = z.infer<typeof gridPageSchema>;
export type GridCell = z.infer<typeof gridFeature>["properties"];
export type GridThresholds = GridPage["meta"]["thresholds"];

export async function fetchGrid(
  bbox: string,
  signal: AbortSignal,
): Promise<GridPage> {
  async function fetchPage(offset: number) {
    const params = new URLSearchParams({
      bbox,
      limit: String(GRID_PAGE_SIZE),
      offset: String(offset),
    });
    const response = await fetch(`/api/v1/grid?${params}`, { signal });
    if (response.status === 503)
      throw new Error("Analisis hotspot belum dijalankan.");
    if (!response.ok) throw new Error("Gagal memuat grid kepadatan.");

    const result = gridPageSchema.safeParse(await response.json());
    if (
      !result.success ||
      result.data.meta.returned !== result.data.data.features.length
    ) {
      throw new Error("Data grid kepadatan tidak valid.");
    }
    return result.data;
  }

  const first = await fetchPage(0);
  const features = [...first.data.features];
  while (features.length < first.meta.total) {
    const next = await fetchPage(features.length);
    if (
      next.meta.run_id !== first.meta.run_id ||
      next.meta.total !== first.meta.total
    ) {
      throw new Error("Analisis baru tersedia. Coba muat grid lagi.");
    }
    if (next.data.features.length === 0)
      throw new Error("Data grid kepadatan tidak lengkap.");
    features.push(...next.data.features);
  }
  return {
    data: { ...first.data, features },
    meta: { ...first.meta, returned: features.length },
  };
}
