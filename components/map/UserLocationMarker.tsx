"use client";

import { Circle, CircleMarker, useMap } from "react-leaflet";

import type { UserLocation } from "./types";

/** Marker posisi pengguna + halo akurasi — DESIGN §5. */
export function UserLocationMarker({ location }: { location: UserLocation }) {
  const map = useMap();
  const tokens = getComputedStyle(map.getContainer());
  // Canvas tidak memakai aturan CSS pada path. Teruskan warna token ke Leaflet.
  const fillColor = tokens.getPropertyValue("--color-info").trim();
  const outline = tokens.getPropertyValue("--color-bg").trim();
  return (
    <>
      {location.accuracy > 0 && (
        <Circle
          center={[location.lat, location.lng]}
          radius={location.accuracy}
          className="kd-user-halo"
          pathOptions={{
            color: fillColor,
            fillColor,
            weight: 1,
            opacity: 0.4,
            fillOpacity: 0.12,
          }}
        />
      )}
      <CircleMarker
        center={[location.lat, location.lng]}
        radius={8}
        className="kd-user-dot"
        pathOptions={{ color: outline, fillColor, weight: 2, fillOpacity: 1 }}
      />
    </>
  );
}
