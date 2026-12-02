"use client";

import L from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";

import type { NearbyPlace } from "@/lib/api/nearby";
import { CATEGORY_MARKER_COLORS } from "@/lib/categories";

function createPinIcon(color: string, active: boolean) {
  return L.divIcon({
    className: `kd-marker${active ? " kd-marker--active" : ""}`,
    html:
      `<svg width="28" height="36" viewBox="0 0 28 36" aria-hidden="true" focusable="false">` +
      `<path d="M14 1C7 1 1.5 6.6 1.5 13.5c0 9.4 12.5 20.3 12.5 20.3s12.5-10.9 12.5-20.3C26.5 6.6 21 1 14 1Z" ` +
      `fill="${color}" stroke="white" stroke-width="1.5"/>` +
      `<circle cx="14" cy="13.5" r="4.5" fill="white"/>` +
      `</svg>`,
    iconSize: [28, 36],
    iconAnchor: [14, 36],
  });
}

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
