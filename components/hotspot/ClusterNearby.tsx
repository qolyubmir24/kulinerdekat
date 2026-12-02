"use client";

import Link from "next/link";

import type { Hotspot } from "@/lib/api/hotspots";
import { DEFAULT_RADIUS_M } from "@/lib/config";
import { formatDistanceMeters } from "@/lib/geo/format";
import { useNearbyPlaces } from "@/lib/hooks/use-nearby-places";

export function ClusterNearby({ centroid }: { centroid: Hotspot["centroid"] }) {
  const query = useNearbyPlaces({
    origin: centroid,
    radius: DEFAULT_RADIUS_M,
    categories: [],
    openOnly: false,
  });

  return (
    <section
      aria-labelledby="cluster-nearby-title"
      className="mt-4 border-t border-border pt-3 text-sm"
    >
      <h3 id="cluster-nearby-title" className="font-semibold">
        Dalam {formatDistanceMeters(DEFAULT_RADIUS_M)} dari pusat klaster
      </h3>
      {!query.data ? (
        <div className="mt-1 text-muted">
          <p role="status">
            {query.fetchStatus === "paused"
              ? "Kamu sedang offline."
              : query.isError
                ? "Gagal memuat tempat terdekat."
                : "Memuat tempat terdekat…"}
          </p>
          {query.isError && query.fetchStatus !== "paused" && (
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="min-h-11 rounded-md px-2 font-semibold text-primary-700 underline focus-visible:outline-2 focus-visible:outline-primary-500"
            >
              Coba lagi
            </button>
          )}
        </div>
      ) : query.data.data.length === 0 ? (
        <p role="status" className="mt-1 text-muted">
          Belum ada tempat makan dalam radius ini.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-border">
          {query.data.data.map((place) => (
            <li key={place.id}>
              <Link
                href={`/place/${place.id}`}
                className="flex min-h-11 items-center justify-between gap-2 rounded-sm py-1 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
              >
                <span>{place.name}</span>
                <span className="shrink-0 text-muted">
                  {formatDistanceMeters(place.distance_m)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
