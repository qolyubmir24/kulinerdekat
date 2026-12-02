import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";

import type { getSupabaseAdminClient } from "@/lib/supabase/admin";

const lookupSpacingMs = 1_100;
const cacheTtlMs = 90 * 24 * 60 * 60 * 1_000;
const defaultBaseUrl = "https://nominatim.openstreetmap.org/";
const addressSchema = z.object({
  kelurahan: z.string().nullable(),
  kecamatan: z.string().nullable(),
  kota: z.string().nullable(),
});

type AreaAddress = z.infer<typeof addressSchema>;
type Centroid = { lat: number; lng: number };

const name = z.string().trim().min(1).optional();
const responseSchema = z.object({
  address: z.object({
    village: name,
    suburb: name,
    town: name,
    city_district: name,
    municipality: name,
    city: name,
    county: name,
  }),
});

export function areaName(address: AreaAddress): string | null {
  const area = address.kelurahan ?? address.kecamatan ?? address.kota;
  return area === null ? null : `Kawasan ${area}`;
}

export function createGeocoder(
  baseUrl: string | undefined,
  userAgent: string | undefined,
) {
  const base = new URL(baseUrl || defaultBaseUrl);
  if (
    !["https:", "http:"].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash
  ) {
    throw new Error(
      "NOMINATIM_BASE_URL harus berupa URL HTTP(S) dasar tanpa kredensial.",
    );
  }
  if (!userAgent?.trim() || userAgent.includes("email@kampus.ac.id")) {
    throw new Error(
      "Isi NOMINATIM_USER_AGENT dengan identitas dan kontak proyek.",
    );
  }
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const endpoint = new URL("reverse", base);
  let nextLookup = 0;

  return {
    namespace: endpoint.href,
    async lookup(lat: string, lng: string): Promise<AreaAddress> {
      const wait = nextLookup - Date.now();
      if (wait > 0) await sleep(wait);
      nextLookup = Date.now() + lookupSpacingMs;

      const url = new URL(endpoint);
      url.search = new URLSearchParams({
        lat,
        lon: lng,
        format: "jsonv2",
        zoom: "14",
        layer: "address",
        "accept-language": "id",
      }).toString();
      const response = await fetch(url, {
        headers: { "User-Agent": userAgent },
        redirect: "error",
        signal: AbortSignal.timeout(15_000),
      });
      if (response.status === 404)
        return { kelurahan: null, kecamatan: null, kota: null };
      if (!response.ok)
        throw new Error(
          `Lookup Nominatim gagal (${response.status}). Batch dihentikan.`,
        );

      const { address } = responseSchema.parse(await response.json());
      return {
        kelurahan: address.village ?? address.suburb ?? null,
        kecamatan:
          address.town ?? address.city_district ?? address.municipality ?? null,
        kota: address.city ?? address.county ?? null,
      };
    },
  };
}

export async function loadClusterAddress(
  supabase: ReturnType<typeof getSupabaseAdminClient>,
  geocoder: ReturnType<typeof createGeocoder>,
  centroid: Centroid,
  allowLookup: boolean,
) {
  const lat = centroid.lat.toFixed(4);
  const lng = centroid.lng.toFixed(4);
  const key = `cluster-label:v1:${geocoder.namespace}:${lat},${lng}`;
  const { data, error } = await supabase
    .from("geocode_cache")
    .select("payload")
    .eq("cache_key", key)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error) throw new Error("Cache geocoding gagal dibaca.");
  if (data) return { address: addressSchema.parse(data.payload), cached: true };
  if (!allowLookup) return null;

  const address = await geocoder.lookup(lat, lng);
  const saved = await supabase.from("geocode_cache").upsert({
    cache_key: key,
    lat: Number(lat),
    lng: Number(lng),
    payload: address,
    expires_at: new Date(Date.now() + cacheTtlMs).toISOString(),
  });
  if (saved.error) throw new Error("Cache geocoding gagal disimpan.");
  return { address, cached: false };
}
