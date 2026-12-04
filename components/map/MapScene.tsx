"use client";

// Dimuat lewat MapView (ssr:false) — AGENTS.md §5.3.
import { useState } from "react";

import { GridLayer } from "@/components/map/GridLayer";
import { HotspotLayer } from "@/components/map/HotspotLayer";
import {
  LayerToggle,
  type MapLayerVisibility,
} from "@/components/map/LayerToggle";
import { ViewportPlaceMarkers } from "@/components/map/ViewportPlaceMarkers";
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
  const [visible, setVisible] = useState<MapLayerVisibility>({
    markers: !hotspot,
    grid: false,
    hotspots: Boolean(hotspot),
  });

  return (
    <div className="relative h-full w-full">
      <MapShell
        center={center}
        zoom={zoom}
        focus={focus}
        onMapClick={onMapClick}
        preferCanvas
      >
        <GridLayer visible={visible.grid} />
        <HotspotLayer
          visible={visible.hotspots}
          onSelect={hotspot?.onSelect}
          selectedId={hotspot?.selectedId}
        />
        {visible.markers && places && onSelect && (
          <PlaceMarkers
            places={places}
            selectedId={selectedId ?? null}
            onSelect={onSelect}
          />
        )}
        {visible.markers && hotspot && <ViewportPlaceMarkers />}
        {userLocation && <UserLocationMarker location={userLocation} />}
      </MapShell>
      <LayerToggle
        compact={Boolean(hotspot)}
        visible={visible}
        onToggle={(layer) =>
          setVisible((current) => ({ ...current, [layer]: !current[layer] }))
        }
      />
    </div>
  );
}
