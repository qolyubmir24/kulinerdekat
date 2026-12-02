// Validasi query API & form — API.md §3.1, AGENTS.md §5.4.
import { z } from "zod";

import { CATEGORY_SLUGS } from "@/lib/categories";
import { DEFAULT_RADIUS_M, MAX_RADIUS_M, MIN_RADIUS_M } from "@/lib/config";

/** `kafe,restoran` → ["kafe","restoran"]; kosong/absen → []. */
const categoriesParam = z
  .string()
  .optional()
  .transform((value) =>
    (value ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  )
  .pipe(z.array(z.enum(CATEGORY_SLUGS)));

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce
    .number()
    .int()
    .min(MIN_RADIUS_M)
    .max(MAX_RADIUS_M)
    .default(DEFAULT_RADIUS_M),
  categories: categoriesParam,
  open_only: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type NearbyQuery = z.infer<typeof nearbyQuerySchema>;
