import { z } from "zod";

export const REVIEW_BODY_LIMIT = 500;
export const REVIEW_RATINGS = [1, 2, 3, 4, 5] as const;

export const reviewBodySchema = z.strictObject({
  rating: z.number().int().min(1).max(5),
  body: z
    .string()
    .trim()
    .refine(
      (body) =>
        Array.from(body).length <= REVIEW_BODY_LIMIT && !body.includes("\0"),
    )
    .optional()
    .default(""),
});

export const reviewQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(50).default(10),
  offset: z.coerce.number().int().min(0).max(2_147_483_647).default(0),
  sort: z.enum(["recent", "rating_desc", "rating_asc"]).default("recent"),
});
