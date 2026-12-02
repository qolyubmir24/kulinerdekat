import { hotspotsListSchema } from "@/lib/validation/hotspots";

export async function fetchHotspots(signal: AbortSignal) {
  const response = await fetch("/api/v1/hotspots?limit=250", { signal });
  if (response.status === 503)
    throw new Error("Analisis hotspot belum dijalankan.");
  if (!response.ok) throw new Error("Gagal memuat klaster hotspot.");

  const result = hotspotsListSchema.safeParse(await response.json());
  if (!result.success) throw new Error("Data klaster hotspot tidak valid.");
  return result.data;
}
