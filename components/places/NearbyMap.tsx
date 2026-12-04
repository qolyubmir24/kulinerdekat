"use client";

import Link from "next/link";

import { MapView, type MapViewProps } from "@/components/map/MapView";
import type { NearbyPlace } from "@/lib/api/nearby";
import { formatDistanceMeters } from "@/lib/geo/format";
import { placeDetailHref } from "@/lib/places/detail-href";

export function NearbyMap({
  visible,
  selected,
  ...map
}: MapViewProps & { visible: boolean; selected?: NearbyPlace }) {
  return (
    <section
      id="nearby-map"
      className={`${visible ? "block" : "hidden lg:block"} relative h-[55dvh] min-h-72 flex-1 lg:h-auto`}
      aria-label="Peta tempat makan"
    >
      <div className="absolute inset-0">
        <MapView {...map} />
      </div>
      <div className="absolute bottom-7 left-3 z-[1000] max-w-[calc(100%-1.5rem)] rounded-xl border border-border bg-bg px-3 py-2 text-sm shadow-md lg:hidden">
        {selected ? (
          <Link
            className="inline-flex min-h-11 items-center font-semibold text-primary-700 underline"
            href={placeDetailHref(selected.id, map.userLocation ?? {})}
          >
            {selected.name} · {formatDistanceMeters(selected.distance_m)}
          </Link>
        ) : (
          "Ketuk peta untuk memilih lokasi pencarian."
        )}
      </div>
    </section>
  );
}
