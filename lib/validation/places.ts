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
      .filter(Boolean),
  )
  .pipe(z.array(z.enum(CATEGORY_SLUGS)));

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const openOnlyParam = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

export const nearbyQuerySchema = z.object({
  lat: z.preprocess(emptyToUndefined, z.coerce.number().min(-90).max(90)),
  lng: z.preprocess(emptyToUndefined, z.coerce.number().min(-180).max(180)),
  radius: z.coerce
    .number()
    .int()
    .min(MIN_RADIUS_M)
    .max(MAX_RADIUS_M)
    .default(DEFAULT_RADIUS_M),
  categories: categoriesParam,
  open_only: openOnlyParam,
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type NearbyQuery = z.infer<typeof nearbyQuerySchema>;

const searchTextParam = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .min(2, "Minimal 2 karakter.")
    .max(100, "Maksimal 100 karakter.")
    .optional(),
);

/** `minLng,minLat,maxLng,maxLat` → objek tervalidasi (API.md §3.2). */
export const bboxParam = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .transform((value, ctx) => {
      const parts = value
        .split(",")
        .map((part) => (part.trim() ? Number(part) : NaN));
      if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
        ctx.addIssue({
          code: "custom",
          message: "bbox harus 4 angka: minLng,minLat,maxLng,maxLat.",
        });
        return z.NEVER;
      }
      const [minLng, minLat, maxLng, maxLat] = parts as [
        number,
        number,
        number,
        number,
      ];
      if (minLng < -180 || maxLng > 180 || minLat < -90 || maxLat > 90) {
        ctx.addIssue({
          code: "custom",
          message: "bbox di luar rentang koordinat.",
        });
        return z.NEVER;
      }
      if (minLng >= maxLng || minLat >= maxLat) {
        ctx.addIssue({
          code: "custom",
          message: "bbox harus minLng < maxLng dan minLat < maxLat.",
        });
        return z.NEVER;
      }
      return { minLng, minLat, maxLng, maxLat };
    })
    .optional(),
);

export const placeSearchSchema = z
  .object({
    q: searchTextParam,
    bbox: bboxParam,
    categories: categoriesParam,
    open_only: openOnlyParam,
    sort: z.enum(["relevance", "rating", "name"]).default("relevance"),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine((value) => value.q !== undefined || value.bbox !== undefined, {
    // Cegah full-table scan saat tidak ada filter sama sekali.
    message: "Isi q (min. 2 karakter) atau bbox.",
    path: ["q"],
  });

export type PlaceSearchQuery = z.infer<typeof placeSearchSchema>;

const optionalCoordinate = (min: number, max: number) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number().min(min).max(max).optional(),
  );

const placeDetailQueryBase = z.object({
  lat: optionalCoordinate(-90, 90),
  lng: optionalCoordinate(-180, 180),
});

export const placeDetailQuerySchema = placeDetailQueryBase.refine(
  (value) => (value.lat === undefined) === (value.lng === undefined),
  {
    message: "lat dan lng harus dikirim bersama.",
    path: ["lat"],
  },
);

export type PlaceDetailQuery = z.infer<typeof placeDetailQuerySchema>;

export const placeIdSchema = z.uuid();
