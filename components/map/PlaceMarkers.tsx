"use client";

import { useMemo } from "react";
import { Marker } from "react-leaflet";

import type { NearbyPlace } from "@/lib/api/nearby";
import { CATEGORY_MARKER_COLORS } from "@/lib/categories";

import { createPinIcon } from "./pin-icon";

export interface PlaceMarkersProps {
  places: NearbyPlace[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** Pin POI di peta; klik menyorot kartu terkait (PRD F2). */
export function PlaceMarkers({
  places,
  selectedId,
  onSelect,
}: PlaceMarkersProps) {
  return (
    <>
      {places.map((place) => (
        <PlaceMarker
          key={place.id}
          place={place}
          active={place.id === selectedId}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

function PlaceMarker({
  place,
  active,
  onSelect,
}: {
  place: NearbyPlace;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  const icon = useMemo(
    () =>
      createPinIcon(
        CATEGORY_MARKER_COLORS[place.category.slug] ??
          "var(--color-cat-lainnya)",
        active
      ),
    [place.category.slug, active]
  );

  return (
    <Marker
      position={[place.lat, place.lng]}
      icon={icon}
      title={`${place.name} — ${place.category.label}`}
      alt={`${place.name}, ${place.category.label}`}
      keyboard
      riseOnHover
      zIndexOffset={active ? 1000 : 0}
      eventHandlers={{ click: () => onSelect(place.id) }}
    />
  );
}
