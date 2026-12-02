import { z } from "zod";

import { BBOX } from "@/lib/config";
import { bboxParam } from "@/lib/validation/places";

export const gridQuerySchema = z.object({
  bbox: bboxParam.transform((bbox) => bbox ?? BBOX),
  class: z.enum(["hotspot", "normal", "quiet"]).optional(),
  limit: z.coerce.number().int().min(1).max(2500).default(1000),
  offset: z.coerce.number().int().min(0).max(2_147_483_647).default(0),
});

export const gridRpcResultSchema = z.object({
  data: z.object({
    type: z.literal("FeatureCollection"),
    features: z.array(z.unknown()),
  }),
  meta: z.object({
    run_id: z.uuid(),
    computed_at: z.string(),
    cell_size_m: z.number().int().positive(),
    thresholds: z.object({
      p10: z.number(),
      p25: z.number(),
      p75: z.number(),
      p90: z.number(),
    }),
    total: z.number().int().nonnegative(),
    returned: z.number().int().nonnegative(),
  }),
});
