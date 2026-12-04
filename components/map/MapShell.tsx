"use client";

// Peta Leaflet — DESIGN.md §5. Selalu dimuat lewat MapView (ssr:false).
import "leaflet/dist/leaflet.css";

import type { ReactNode } from "react";
import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";

import { MAP_ZOOM_MAX, MAP_ZOOM_MIN } from "@/lib/config";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/map";

import type { LatLng } from "./types";

export interface MapShellProps {
  center: LatLng;
  zoom: number;
  focus?: LatLng | null;
  onMapClick?: (point: LatLng) => void;
  zoomControl?: boolean;
  scrollWheelZoom?: boolean;
  preferCanvas?: boolean;
  children?: ReactNode;
}

function MapEffects({
  center,
  zoom,
  focus,
  onMapClick,
}: Pick<MapShellProps, "center" | "zoom" | "focus" | "onMapClick">) {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (map.getContainer().clientWidth) map.invalidateSize({ pan: false });
    });
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    map.setView([center.lat, center.lng], zoom);
  }, [map, center.lat, center.lng, zoom]);

  useEffect(() => {
    if (!focus) return;
    map.panTo([focus.lat, focus.lng]);
  }, [map, focus]);

  useMapEvents({
    click(event) {
      onMapClick?.({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  return null;
}

export default function MapShell({
  center,
  zoom,
  focus,
  onMapClick,
  zoomControl = true,
  scrollWheelZoom = true,
  preferCanvas = false,
  children,
}: MapShellProps) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      minZoom={MAP_ZOOM_MIN}
      maxZoom={MAP_ZOOM_MAX}
      zoomControl={false}
      scrollWheelZoom={scrollWheelZoom}
      preferCanvas={preferCanvas}
      className="h-full w-full"
    >
      <TileLayer url={MAP_TILE_URL} attribution={MAP_ATTRIBUTION} />
      {zoomControl && <ZoomControl position="topleft" />}
      <MapEffects
        center={center}
        zoom={zoom}
        focus={focus}
        onMapClick={onMapClick}
      />
      {children}
    </MapContainer>
  );
}
