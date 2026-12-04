"use client";

import { useQuery } from "@tanstack/react-query";
import { List, Map } from "lucide-react";
import { useEffect, useState } from "react";

import { LocateButton } from "@/components/map/LocateButton";
import type { LatLng, UserLocation } from "@/components/map/types";
import { NearbyMap } from "@/components/places/NearbyMap";
import { NearbySearch } from "@/components/places/NearbySearch";
import { PlaceList } from "@/components/places/PlaceList";
import { fetchPlaceSearch } from "@/lib/api/search";
import type { CategorySlug } from "@/lib/categories";
import {
  DEFAULT_RADIUS_M,
  MAP_ZOOM_DEFAULT,
  MAP_ZOOM_LOCATED,
} from "@/lib/config";
import {
  serializeExplorerParams,
  type ExplorerState,
} from "@/lib/explorer-url";
import { haversineMeters } from "@/lib/geo/distance";
import { formatDistanceMeters } from "@/lib/geo/format";
import { useNearbyPlaces } from "@/lib/hooks/use-nearby-places";

const controlClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-bg px-3 text-sm font-semibold text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-primary-700";

export function NearbyExplorer({
  accountId,
  initial,
  locateOnStart,
}: {
  accountId: string | null;
  initial: ExplorerState;
  locateOnStart: boolean;
}) {
  const [filters, setFilters] = useState(initial);
  const { origin, radius, categories, openOnly, query } = filters;
  const [focus, setFocus] = useState<LatLng | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [mapVisible, setMapVisible] = useState(false);
  useEffect(() => {
    const url = `/terdekat?${serializeExplorerParams(filters)}`;
    if (url !== window.location.pathname + window.location.search)
      window.history.replaceState(null, "", url);
  }, [filters]);

  const nearby = useNearbyPlaces({
    origin,
    radius,
    categories,
    openOnly,
    autoRadius: true,
    enabled: !query,
  });
  const searchResults = useQuery({
    queryKey: ["place-search", query, categories],
    queryFn: ({ signal }) =>
      fetchPlaceSearch(
        { q: query, categories, sort: "relevance", limit: 20, offset: 0 },
        signal,
      ),
    enabled: Boolean(query),
  });
  const activeQuery = query ? searchResults : nearby;
  const namedPlaces = searchResults.data?.data
    .filter((place) => !openOnly || place.is_open_now !== false)
    .map((place) => ({
      ...place,
      distance_m: Math.round(haversineMeters(origin, place)),
      thumbnail: null,
    }));
  const places = (query ? namedPlaces : nearby.data?.data) ?? [];
  const total =
    query && openOnly ? places.length : (activeQuery.data?.meta.total ?? 0);
  const selected = places.find((place) => place.id === selectedId);

  function changeFilters(patch: Partial<ExplorerState>) {
    setFilters((current) => ({
      ...current,
      radius: DEFAULT_RADIUS_M,
      ...patch,
    }));
    setSelectedId(null);
    setFocus(null);
  }

  function locate(location: UserLocation) {
    const point = { lat: location.lat, lng: location.lng };
    changeFilters({ origin: point });
    setUserLocation(location);
    setGeoError(null);
    setFocus(point);
  }

  function select(id: string) {
    const place = places.find((item) => item.id === id);
    setSelectedId(id);
    if (place) setFocus({ lat: place.lat, lng: place.lng });
  }

  function toggleCategory(slug: CategorySlug) {
    changeFilters({
      categories: categories.includes(slug)
        ? categories.filter((entry) => entry !== slug)
        : [...categories, slug],
    });
  }

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 lg:px-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-primary-700 sm:text-3xl">
          Tempat makan terdekat
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className={`${controlClass} lg:hidden`}
            onClick={() => setMapVisible(!mapVisible)}
            aria-controls="nearby-map nearby-results"
            aria-pressed={mapVisible}
          >
            {mapVisible ? (
              <List className="size-4" aria-hidden="true" />
            ) : (
              <Map className="size-4" aria-hidden="true" />
            )}
            {mapVisible ? "Lihat daftar" : "Lihat peta"}
          </button>
          <LocateButton
            autoStart={locateOnStart}
            onLocate={locate}
            onError={setGeoError}
          />
        </div>
      </div>
      {geoError && (
        <p
          role="status"
          className="border-b border-border bg-accent-soft px-4 py-2 text-sm text-accent-600"
        >
          {geoError}
        </p>
      )}
      {userLocation && userLocation.accuracy > 100 && (
        <p className="border-b border-border px-4 py-2 text-xs text-muted">
          Akurasi lokasi ±{formatDistanceMeters(userLocation.accuracy)}
        </p>
      )}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section
          id="nearby-results"
          className={`${mapVisible ? "hidden lg:flex" : "flex"} min-h-0 flex-1 flex-col bg-bg lg:w-[390px] lg:flex-none lg:border-r lg:border-border xl:w-[430px]`}
          aria-label="Hasil pencarian"
        >
          <NearbySearch
            query={query}
            onSearch={(value) => changeFilters({ query: value })}
            selected={categories}
            openOnly={openOnly}
            onToggle={toggleCategory}
            onReset={() => changeFilters({ categories: [] })}
            onToggleOpen={() => changeFilters({ openOnly: !openOnly })}
          />
          <PlaceList
            accountId={accountId}
            places={places}
            total={total}
            radius={nearby.data?.meta.radius_m ?? radius}
            searching={Boolean(query)}
            isLoading={activeQuery.isLoading}
            isFetching={activeQuery.isFetching}
            offline={activeQuery.isPaused}
            error={activeQuery.error}
            selectedId={selectedId}
            origin={userLocation}
            onSelect={select}
            onRetry={() => void activeQuery.refetch()}
          />
        </section>
        <NearbyMap
          visible={mapVisible}
          selected={selected}
          center={origin}
          zoom={userLocation ? MAP_ZOOM_LOCATED : MAP_ZOOM_DEFAULT}
          focus={focus}
          userLocation={userLocation}
          places={places}
          selectedId={selectedId}
          onSelect={select}
          onMapClick={(point) => changeFilters({ origin: point })}
        />
      </div>
    </main>
  );
}
