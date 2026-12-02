"use client";

// Layar utama: peta + daftar terdekat, state bersama untuk marker ↔ kartu
// (PRD F1–F2, DESIGN §4). Radius/kategori masih tetap; kontrolnya menyusul
// di M2-07/M2-08.
import { useState } from "react";

import { LocateButton } from "@/components/map/LocateButton";
import { MapView } from "@/components/map/MapView";
import type { LatLng, UserLocation } from "@/components/map/types";
import { PlaceList } from "@/components/places/PlaceList";
import type { CategorySlug } from "@/lib/categories";
import {
  DEFAULT_RADIUS_M,
  MAP_CENTER,
  MAP_ZOOM_DEFAULT,
  MAP_ZOOM_LOCATED,
  MAX_RADIUS_M,
} from "@/lib/config";
import { formatNumber } from "@/lib/geo/format";
import { useNearbyPlaces } from "@/lib/hooks/use-nearby-places";

// Referensi stabil agar query key tidak berubah setiap render.
const NO_CATEGORIES: CategorySlug[] = [];

export function NearbyExplorer() {
  const [origin, setOrigin] = useState<LatLng>({
    lat: MAP_CENTER.lat,
    lng: MAP_CENTER.lng,
  });
  const [focus, setFocus] = useState<LatLng | null>(null);
  const [zoom, setZoom] = useState(MAP_ZOOM_DEFAULT);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [radius, setRadius] = useState(DEFAULT_RADIUS_M);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const { data, isLoading, isFetching, error, refetch } = useNearbyPlaces({
    origin,
    radius,
    categories: NO_CATEGORIES,
    openOnly: false,
  });

  const places = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const nextRadius = Math.min(radius * 2, MAX_RADIUS_M);
  const accuracyLabel =
    userLocation && userLocation.accuracy > 100
      ? `Akurasi ±${formatNumber(userLocation.accuracy, 0)} m`
      : null;

  function handleSelect(id: string) {
    setSelectedId(id);
    const place = places.find((item) => item.id === id);
    if (place) setFocus({ lat: place.lat, lng: place.lng });
  }

  function handleLocate(location: UserLocation) {
    setUserLocation(location);
    const point = { lat: location.lat, lng: location.lng };
    setOrigin(point);
    setFocus(point);
    setZoom(MAP_ZOOM_LOCATED);
    setGeoError(null);
    setSelectedId(null);
  }

  function handleMapClick(point: LatLng) {
    // F1: klik peta memindahkan pusat pencarian, bukan menyimpan koordinat.
    setOrigin(point);
    setSelectedId(null);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <section className="relative h-[46dvh] shrink-0 lg:order-2 lg:h-auto lg:min-h-0 lg:flex-1">
        <MapView
          center={origin}
          zoom={zoom}
          focus={focus}
          userLocation={userLocation}
          places={places}
          selectedId={selectedId}
          onSelect={handleSelect}
          onMapClick={handleMapClick}
        />

        <div className="absolute bottom-14 right-3 z-[1000]">
          <LocateButton
            key={retryKey}
            autoStart={retryKey > 0}
            onLocate={handleLocate}
            onError={setGeoError}
          />
        </div>
      </section>

      <aside className="order-2 flex min-h-0 flex-1 flex-col border-t border-border bg-bg lg:order-1 lg:w-[400px] lg:flex-none lg:border-r lg:border-t-0 xl:w-[440px]">
        <div className="border-b border-border px-4 py-3">
          <h1 className="text-base font-semibold">Tempat makan terdekat</h1>
          <p className="text-xs text-muted">
            {accuracyLabel ?? "Klik peta untuk memilih titik pusat."}
          </p>
        </div>

        {geoError && (
          <div
            role="status"
            className="border-b border-warning/30 bg-warning/5 px-4 py-3 text-sm"
          >
            <p className="font-medium">{geoError}</p>
            <p className="mt-1 text-xs text-muted">
              Kamu tetap bisa menjelajah peta dan memilih titik pusat dengan
              klik peta.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRetryKey((value) => value + 1)}
                className="inline-flex min-h-11 items-center rounded-md bg-primary-500 px-4 text-xs font-semibold text-inverse hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
              >
                Coba lagi
              </button>
              <button
                type="button"
                onClick={() => setGeoError(null)}
                className="inline-flex min-h-11 items-center rounded-md border border-border px-4 text-xs font-semibold hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        <PlaceList
          places={places}
          total={total}
          radius={radius}
          nextRadius={nextRadius}
          isLoading={isLoading}
          isFetching={isFetching}
          error={error}
          selectedId={selectedId}
          onSelect={handleSelect}
          onRetry={() => void refetch()}
          onExpandRadius={() => setRadius(nextRadius)}
        />
      </aside>
    </div>
  );
}
