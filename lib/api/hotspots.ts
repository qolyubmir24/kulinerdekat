import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import {
  hotspotDetailSchema,
  hotspotsListSchema,
  statsSummarySchema,
} from "@/lib/validation/hotspots";

export async function fetchHotspots(signal: AbortSignal) {
  const response = await fetch("/api/v1/hotspots?limit=250", { signal });
  if (response.status === 503)
    throw new Error("Analisis hotspot belum dijalankan.");
  if (!response.ok) throw new Error("Gagal memuat klaster hotspot.");

  const result = hotspotsListSchema.safeParse(await response.json());
  if (!result.success) throw new Error("Data klaster hotspot tidak valid.");
  return result.data;
}

export type Hotspots = Awaited<ReturnType<typeof fetchHotspots>>;
export type Hotspot = Hotspots["data"][number];

export const hotspotsOptions = queryOptions({
  queryKey: ["hotspot-clusters"],
  queryFn: ({ signal }) => fetchHotspots(signal),
  staleTime: 5 * 60 * 1000,
});

export async function fetchHotspotDetail(id: number, signal: AbortSignal) {
  const response = await fetch(`/api/v1/hotspots/${id}`, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Gagal memuat detail klaster.");

  return hotspotDetailSchema.parse(await response.json());
}

const statsEnvelope = z.object({ data: statsSummarySchema });

export async function fetchHotspotStats(signal: AbortSignal) {
  const response = await fetch("/api/v1/stats/summary", { signal });
  if (response.status === 503) return null;
  if (!response.ok) throw new Error("Gagal memuat statistik hotspot.");

  return statsEnvelope.parse(await response.json()).data;
}
