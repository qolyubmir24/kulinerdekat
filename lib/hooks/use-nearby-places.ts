"use client";

// Hook data nearby — ARCHITECTURE.md §5.3 (TanStack Query, cache 30 detik).
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import {
  fetchNearby,
  fetchNearbyWithAutoRadius,
  type NearbyResponse,
  type NearbyApiError,
} from "@/lib/api/nearby";
import type { CategorySlug } from "@/lib/categories";

export interface UseNearbyPlacesParams {
  origin: { lat: number; lng: number };
  radius: number;
  categories: CategorySlug[];
  openOnly: boolean;
  autoRadius?: boolean;
  enabled?: boolean;
}

export function useNearbyPlaces({
  origin,
  radius,
  categories,
  openOnly,
  autoRadius = false,
  enabled = true,
}: UseNearbyPlacesParams) {
  // Posisi dibulatkan 4 desimal (~11 m) hanya untuk query key, bukan request.
  const keyLat = origin.lat.toFixed(4);
  const keyLng = origin.lng.toFixed(4);

  return useQuery<NearbyResponse, NearbyApiError>({
    queryKey: [
      "nearby",
      keyLat,
      keyLng,
      radius,
      categories,
      openOnly,
      autoRadius,
    ],
    enabled,
    queryFn: ({ signal }) =>
      (autoRadius ? fetchNearbyWithAutoRadius : fetchNearby)(
        {
          lat: origin.lat,
          lng: origin.lng,
          radius,
          categories,
          open_only: openOnly,
          limit: 20,
          offset: 0,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
  });
}
