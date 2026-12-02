"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMap, useMapEvents } from "react-leaflet";

import { MapLayerFeedback } from "@/components/map/MapLayerFeedback";
import { PlaceMarkers } from "@/components/map/PlaceMarkers";
import { DEFAULT_RADIUS_M } from "@/lib/config";
import { useNearbyPlaces } from "@/lib/hooks/use-nearby-places";

export function ViewportPlaceMarkers() {
  const router = useRouter();
  const map = useMap();
  const [origin, setOrigin] = useState(() => map.wrapLatLng(map.getCenter()));
  useMapEvents({ moveend: () => setOrigin(map.wrapLatLng(map.getCenter())) });
  const query = useNearbyPlaces({
    origin,
    radius: DEFAULT_RADIUS_M,
    categories: [],
    openOnly: false,
  });

  if (query.data?.data.length) {
    return (
      <PlaceMarkers
        places={query.data.data}
        selectedId={null}
        onSelect={(id) => router.push(`/place/${id}`)}
      />
    );
  }

  const message =
    query.fetchStatus === "paused"
      ? "Kamu sedang offline."
      : query.isError
        ? "Gagal memuat marker tempat makan."
        : query.isFetching
          ? "Memuat marker tempat makan…"
          : "Belum ada tempat makan dalam 1 km dari pusat peta.";

  return (
    <MapLayerFeedback
      position="markers"
      message={message}
      onRetry={
        query.isError && query.fetchStatus !== "paused"
          ? () => void query.refetch()
          : undefined
      }
    />
  );
}
