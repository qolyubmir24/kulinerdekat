import { z } from "zod";

import { placeIdSchema } from "@/lib/validation/places";

export const favoritesQuerySchema = z.strictObject({
  place_ids: z
    .string()
    .max(1850)
    .transform((value) => value.split(","))
    .pipe(z.array(placeIdSchema).min(1).max(50))
    .optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(2_147_483_647).default(0),
});

export const favoriteBodySchema = z.strictObject({ place_id: placeIdSchema });
