import { z } from "zod";

export const REVIEW_BODY_LIMIT = 500;
export const REVIEW_PAGE_SIZE = 10;
export const REVIEW_RATINGS = [1, 2, 3, 4, 5] as const;
const MAX_REVIEW_OFFSET = 2_147_483_647;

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
  limit: z.coerce.number().int().min(1).max(50).default(REVIEW_PAGE_SIZE),
  offset: z.coerce.number().int().min(0).max(MAX_REVIEW_OFFSET).default(0),
  sort: z.enum(["recent", "rating_desc", "rating_asc"]).default("recent"),
});

export const reviewPageSchema = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number)
  .pipe(z.int().max(Math.floor(MAX_REVIEW_OFFSET / REVIEW_PAGE_SIZE) + 1));
