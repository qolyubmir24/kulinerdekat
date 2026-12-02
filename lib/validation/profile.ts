import { z } from "zod";

export const DISPLAY_NAME_LIMIT = 60;

export const profilePatchSchema = z.strictObject({
  display_name: z
    .string()
    .trim()
    .min(1)
    .refine((name) => Array.from(name).length <= DISPLAY_NAME_LIMIT)
    .refine((name) => !name.includes("\0")),
});

export const profileQuerySchema = z.strictObject({});
