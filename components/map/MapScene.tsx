"use client";

// Satu-satunya modul yang boleh mengimpor react-leaflet/leaflet secara
// statis. Dimuat lewat MapView (ssr:false) — AGENTS.md §5.3.
import { Flame, Layers } from "lucide-react";
import { useState } from "react";

import { GridLayer } from "@/components/map/GridLayer";
import { HotspotLayer } from "@/components/map/HotspotLayer";
import type { NearbyPlace } from "@/lib/api/nearby";
import type { Hotspot } from "@/lib/api/hotspots";

import MapShell from "./MapShell";
import { PlaceMarkers } from "./PlaceMarkers";
import { UserLocationMarker } from "./UserLocationMarker";
import type { LatLng, UserLocation } from "./types";

export interface MapSceneProps {
  center: LatLng;
  zoom: number;
  focus?: LatLng | null;
  userLocation?: UserLocation | null;
  places?: NearbyPlace[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onMapClick?: (point: LatLng) => void;
  hotspot?: {
    selectedId?: number;
    onSelect: (cluster: Hotspot, runId: string) => void;
  };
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
  hotspot,
}: MapSceneProps) {
  const [showGrid, setShowGrid] = useState(Boolean(hotspot));
  const [showHotspots, setShowHotspots] = useState(Boolean(hotspot));

  return (
    <div className="relative h-full w-full">
      <MapShell
        center={center}
        zoom={zoom}
        focus={focus}
        onMapClick={onMapClick}
        preferCanvas
      >
        {showGrid && <GridLayer />}
        {showHotspots && (
          <HotspotLayer
            gridVisible={showGrid}
            onSelect={hotspot?.onSelect}
            selectedId={hotspot?.selectedId}
          />
        )}
        {places && onSelect && (
          <PlaceMarkers
            places={places}
            selectedId={selectedId ?? null}
            onSelect={onSelect}
          />
        )}
        {userLocation && <UserLocationMarker location={userLocation} />}
      </MapShell>
      <div
        className="absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2"
        role="group"
        aria-label="Layer peta"
      >
        {[
          {
            label: "Kepadatan",
            icon: Layers,
            shown: showGrid,
            setShown: setShowGrid,
          },
          {
            label: "Hotspot",
            icon: Flame,
            shown: showHotspots,
            setShown: setShowHotspots,
          },
        ].map(({ label, icon: Icon, shown, setShown }) => (
          <button
            key={label}
            type="button"
            aria-pressed={shown}
            onClick={() => setShown((active) => !active)}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-bg px-3 text-xs font-semibold text-text shadow-md hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500 aria-pressed:border-accent-600 aria-pressed:text-accent-600"
          >
            <Icon aria-hidden="true" size={16} />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
