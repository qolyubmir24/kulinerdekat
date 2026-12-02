"use client";

// Mini-map satu POI — hanya dimuat lewat MiniMap (ssr:false), AGENTS.md §5.3.
import { useMemo } from "react";
import { Marker } from "react-leaflet";

import { CATEGORY_MARKER_COLORS, type CategorySlug } from "@/lib/categories";

import MapShell from "./MapShell";
import { createPinIcon } from "./pin-icon";

export interface MiniMapSceneProps {
  lat: number;
  lng: number;
  name: string;
  category: CategorySlug;
}

export default function MiniMapScene({
  lat,
  lng,
  name,
  category,
}: MiniMapSceneProps) {
  const icon = useMemo(
    () =>
      createPinIcon(
        CATEGORY_MARKER_COLORS[category] ?? "var(--color-cat-lainnya)",
        true
      ),
    [category]
  );

  return (
    <MapShell
      center={{ lat, lng }}
      zoom={16}
      zoomControl={false}
      scrollWheelZoom={false}
    >
      <Marker
        position={[lat, lng]}
        icon={icon}
        title={name}
        alt={name}
        keyboard
      />
    </MapShell>
  );
}
