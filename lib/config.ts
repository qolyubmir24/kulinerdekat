import { z } from "zod";

/**
 * Konstanta wilayah studi KulinerDekat — AGENTS.md §2, ARCHITECTURE §4.
 * Semua nilai bersifat metodologi; perubahan perlu update dokumen + TODO.
 */

/** Wilayah studi Yogyakarta (minLng, minLat, maxLng, maxLat), EPSG:4326. */
export const BBOX = {
  minLng: 110.3,
  minLat: -7.9,
  maxLng: 110.5,
  maxLat: -7.65,
} as const;

export type BBox = typeof BBOX;

/** Pusat peta awal, AGENTS.md §2. */
export const MAP_CENTER = { lat: -7.7956, lng: 110.3695 } as const;
export const MAP_ZOOM_DEFAULT = 13;
export const MAP_ZOOM_LOCATED = 15;
export const MAP_ZOOM_MIN = 3;
export const MAP_ZOOM_MAX = 19;

/** Radius pencarian default & batasan, AGENTS.md §2. */
export const DEFAULT_RADIUS_M = 1000;
export const MIN_RADIUS_M = 250;
export const MAX_RADIUS_M = 5000;

/** Parameter analisis (metodologi laporan — jangan ubah diam-diam, AGENTS.md §10.9). */
export const ANALYSIS_PARAMS = {
  CELL_SIZE_M: 500,
  EPS_M: 300,
  MINPOINTS: 8,
  HOTSPOT_MIN_POI: 3,
  HOTSPOT_CLUSTER_MIN_POI: 20,
} as const;

export const TIMEZONE = "Asia/Jakarta" as const;

/** Validasi env (M0-16, AGENTS.md §7). */
const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  ANALYSIS_SECRET: z.string().min(32),
  NEXT_PUBLIC_MAP_TILE_URL: z.string().min(1),
  NEXT_PUBLIC_MAP_ATTRIBUTION: z.string().min(1),
  NOMINATIM_USER_AGENT: z.string().min(1),
});

const analysisEnvSchema = envSchema.pick({
  NEXT_PUBLIC_SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
  ANALYSIS_SECRET: true,
});

const publicSupabaseEnvSchema = envSchema.pick({
  NEXT_PUBLIC_SUPABASE_URL: true,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: true,
});

export function getSupabasePublicEnv() {
  return publicSupabaseEnvSchema.parse(process.env);
}

export function getAnalysisEnv() {
  return analysisEnvSchema.parse(process.env);
}

/**
 * Baca env tervalidasi (server only). Gagal startup cepat bila kunci hilang —
 * lebih baik error jelas di boot daripada 500 misterius di runtime.
 * ponytail: validasi saat first access per proses, bukan per request;
 * upgrade path: tampilkan daftar field yang salah bila perlu pesan lebih rinci.
 */
let cachedEnv: z.infer<typeof envSchema> | null = null;

export function getEnv(): z.infer<typeof envSchema> {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues
      .map((i) => i.path.join("."))
      .join(", ");
    throw new Error(
      `Env tidak valid: ${missing}. Salin .env.example ke .env.local lalu isi.`
    );
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}
