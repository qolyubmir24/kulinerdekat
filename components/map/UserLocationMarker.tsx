"use client";

import { Circle, CircleMarker } from "react-leaflet";

import type { UserLocation } from "./types";

/** Marker posisi pengguna + halo akurasi — DESIGN §5. */
export function UserLocationMarker({ location }: { location: UserLocation }) {
  return (
    <>
      {location.accuracy > 0 && (
        <Circle
          center={[location.lat, location.lng]}
          radius={location.accuracy}
          className="kd-user-halo"
          pathOptions={{ weight: 1, opacity: 0.4, fillOpacity: 0.12 }}
        />
      )}
      <CircleMarker
        center={[location.lat, location.lng]}
        radius={8}
        className="kd-user-dot"
        pathOptions={{ weight: 2, fillOpacity: 1 }}
      />
    </>
  );
}
