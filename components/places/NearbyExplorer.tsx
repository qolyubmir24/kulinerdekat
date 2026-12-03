"use client";

// Layar utama: peta + daftar terdekat, dengan filter radius/kategori yang
// tersimpan di URL (PRD F1–F3, DESIGN §4). State dipakai bersama agar klik
// marker ↔ kartu selalu sinkron.
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { LocateButton } from "@/components/map/LocateButton";
import { MapView } from "@/components/map/MapView";
import type { LatLng, UserLocation } from "@/components/map/types";
import { CategoryChips } from "@/components/places/CategoryChips";
import { PlaceList } from "@/components/places/PlaceList";
import { RadiusSlider } from "@/components/places/RadiusSlider";
import type { CategorySlug } from "@/lib/categories";
import {
  DEFAULT_RADIUS_M,
  MAP_CENTER,
  MAP_ZOOM_DEFAULT,
  MAP_ZOOM_LOCATED,
  MAX_RADIUS_M,
} from "@/lib/config";
import {
  parseExplorerParams,
  serializeExplorerParams,
} from "@/lib/explorer-url";
import { formatNumber } from "@/lib/geo/format";
import { useCategories } from "@/lib/hooks/use-categories";
import { useNearbyPlaces } from "@/lib/hooks/use-nearby-places";

const DEBOUNCE_RADIUS_MS = 300;

export function NearbyExplorer({ accountId }: { accountId: string | null }) {
  const searchParams = useSearchParams();

  const [ready, setReady] = useState(false);
  const [origin, setOrigin] = useState<LatLng>({
    lat: MAP_CENTER.lat,
    lng: MAP_CENTER.lng,
  });
  const [focus, setFocus] = useState<LatLng | null>(null);
  const [zoom, setZoom] = useState(MAP_ZOOM_DEFAULT);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [radius, setRadius] = useState(DEFAULT_RADIUS_M);
  const [queryRadius, setQueryRadius] = useState(DEFAULT_RADIUS_M);
  const [categories, setCategories] = useState<CategorySlug[]>([]);
  const [openOnly, setOpenOnly] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const { data: categoryData } = useCategories();

  // Baca URL sekali setelah mount (menghindari hydration mismatch karena
  // halaman diprerender statis).
  useEffect(() => {
    const initial = parseExplorerParams(
      new URLSearchParams(searchParams.toString())
    );
    setOrigin(initial.origin);
    setRadius(initial.radius);
    setQueryRadius(initial.radius);
    setCategories(initial.categories);
    setOpenOnly(initial.openOnly);
    setReady(true);
  }, [searchParams]);

  // Debounce request radius 300 ms; URL tetap diperbarui segera.
  useEffect(() => {
    if (!ready || radius === queryRadius) return;
    const timer = setTimeout(
      () => setQueryRadius(radius),
      DEBOUNCE_RADIUS_MS
    );
    return () => clearTimeout(timer);
  }, [radius, queryRadius, ready]);

  // Simpan state di URL tanpa navigasi server (shareable & back/forward).
  useEffect(() => {
    if (!ready) return;
    const query = serializeExplorerParams({
      origin,
      radius,
      categories,
      openOnly,
    });
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${query}`
    );
  }, [ready, origin, radius, categories, openOnly]);

  const { data, isLoading, isFetching, error, refetch } = useNearbyPlaces({
    origin,
    radius: queryRadius,
    categories,
    openOnly,
  });

  const places = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const nextRadius = Math.min(radius * 2, MAX_RADIUS_M);
  const accuracyLabel =
    userLocation && userLocation.accuracy > 100
      ? `Akurasi ±${formatNumber(userLocation.accuracy, 0)} m`
      : null;
  const resultLabel = isLoading
    ? "Memuat…"
    : `${formatNumber(total)} hasil`;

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

  function handleToggleCategory(slug: CategorySlug) {
    setCategories((current) =>
      current.includes(slug)
        ? current.filter((item) => item !== slug)
        : [...current, slug]
    );
    setSelectedId(null);
  }

  function handleResetCategories() {
    setCategories([]);
    setSelectedId(null);
  }

  function handleToggleOpen() {
    setOpenOnly((value) => !value);
    setSelectedId(null);
  }

  function handleExpandRadius() {
    setRadius(nextRadius);
    setQueryRadius(nextRadius);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <section className="relative h-[42dvh] shrink-0 lg:order-2 lg:h-auto lg:min-h-0 lg:flex-1">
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
        <div className="border-b border-border px-4 py-2">
          <h1 className="text-base font-semibold">Tempat makan terdekat</h1>
          <p className="text-xs text-muted">
            {accuracyLabel ?? "Klik peta untuk memilih titik pusat."}
          </p>
        </div>

        <div className="space-y-3 border-b border-border px-4 py-3">
          <RadiusSlider value={radius} onChange={setRadius} />
          <CategoryChips
            categories={categoryData?.data}
            selected={categories}
            openOnly={openOnly}
            resultLabel={resultLabel}
            onToggle={handleToggleCategory}
            onReset={handleResetCategories}
            onToggleOpen={handleToggleOpen}
          />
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
          accountId={accountId}
          places={places}
          total={total}
          radius={queryRadius}
          nextRadius={nextRadius}
          isLoading={isLoading}
          isFetching={isFetching}
          error={error}
          selectedId={selectedId}
          origin={
            userLocation
              ? { lat: userLocation.lat, lng: userLocation.lng }
              : null
          }
          onSelect={handleSelect}
          onRetry={() => void refetch()}
          onExpandRadius={handleExpandRadius}
        />
      </aside>
    </div>
  );
}
