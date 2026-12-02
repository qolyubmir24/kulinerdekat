import { z } from "zod";

import { ANALYSIS_PARAMS } from "@/lib/config";
import { bboxParam } from "@/lib/validation/places";

const MAX_POSTGRES_INTEGER = 2_147_483_647;
const count = z.number().int().nonnegative();
const area = z.number().nonnegative();
const category = z.object({ slug: z.string(), label: z.string() });
const runMeta = z.object({ run_id: z.uuid(), computed_at: z.string() });
const cluster = z.object({
  cluster_id: count,
  label: z.string(),
  poi_count: count,
  area_km2: area,
  density_per_km2: area,
  dominant_category: category.nullable(),
});

export const hotspotsQuerySchema = z.object({
  bbox: bboxParam,
  min_places: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_POSTGRES_INTEGER)
    .default(ANALYSIS_PARAMS.HOTSPOT_CLUSTER_MIN_POI),
  sort: z.enum(["density", "places", "area"]).default("density"),
  limit: z.coerce.number().int().min(1).max(250).default(50),
});

export const clusterIdSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().nonnegative().max(MAX_POSTGRES_INTEGER));

export const noHotspotQuerySchema = z.strictObject({});

export const hotspotsListSchema = z.object({
  data: z.array(
    cluster.extend({
      centroid: z.object({ lat: z.number(), lng: z.number() }),
      geom: z.object({
        type: z.literal("MultiPolygon"),
        coordinates: z.array(
          z.array(z.array(z.tuple([z.number(), z.number()]))),
        ),
      }),
    }),
  ),
  meta: runMeta.extend({
    total: count,
    thresholds: z.object({
      eps_m: z.number().int().positive(),
      minpoints: z.number().int().positive(),
    }),
  }),
});

export const hotspotDetailSchema = z.object({
  data: cluster
    .extend({
      category_breakdown: z.array(category.extend({ count })),
      top_places: z.array(
        z.object({
          id: z.uuid(),
          name: z.string(),
          rating: z.object({ avg: z.number(), count }),
        }),
      ),
    })
    .nullable(),
  meta: runMeta,
});

export const statsSummarySchema = z.object({
  total_places: count,
  hotspot_cells: count,
  quiet_cells: count,
  clusters: count,
  area_km2: area,
  computed_at: z.string(),
});
