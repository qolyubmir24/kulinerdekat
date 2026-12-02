"use client";

// Satu-satunya modul yang boleh mengimpor react-leaflet/leaflet secara
// statis. Dimuat lewat MapView (ssr:false) — AGENTS.md §5.3.
import type { NearbyPlace } from "@/lib/api/nearby";

import MapShell from "./MapShell";
import { PlaceMarkers } from "./PlaceMarkers";
import { UserLocationMarker } from "./UserLocationMarker";
import type { LatLng, UserLocation } from "./types";

export interface MapSceneProps {
  center: LatLng;
  zoom: number;
  focus?: LatLng | null;
  userLocation?: UserLocation | null;
  places: NearbyPlace[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMapClick?: (point: LatLng) => void;
}

export default function MapScene({
  center,
  zoom,
  focus,
  userLocation,
  places,
  selectedId,
  onSelect,
  onMapClick,
}: MapSceneProps) {
  return (
    <MapShell center={center} zoom={zoom} focus={focus} onMapClick={onMapClick}>
      <PlaceMarkers
        places={places}
        selectedId={selectedId}
        onSelect={onSelect}
      />
      {userLocation && <UserLocationMarker location={userLocation} />}
    </MapShell>
  );
}
