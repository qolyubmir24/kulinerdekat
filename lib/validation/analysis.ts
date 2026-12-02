import { z } from "zod";

import { ANALYSIS_PARAMS } from "@/lib/config";

const MAX_POSTGRES_INTEGER = 2_147_483_647;

export const analysisBodySchema = z.strictObject({
  cell_size_m: z
    .number()
    .int()
    .min(250)
    .max(MAX_POSTGRES_INTEGER)
    .default(ANALYSIS_PARAMS.CELL_SIZE_M),
  eps_m: z.number().int().min(1).max(1_000).default(ANALYSIS_PARAMS.EPS_M),
  minpoints: z
    .number()
    .int()
    .min(1)
    .max(MAX_POSTGRES_INTEGER)
    .default(ANALYSIS_PARAMS.MINPOINTS),
});
