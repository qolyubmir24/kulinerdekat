"use client";

// Daftar hasil nearby + state loading/empty/error — DESIGN.md §4.10, PRD F2.
import { useEffect, useRef } from "react";

import type { NearbyPlace } from "@/lib/api/nearby";
import { formatDistanceMeters, formatNumber } from "@/lib/geo/format";

import { PlaceCard } from "./PlaceCard";

export interface PlaceListProps {
  accountId: string | null;
  places: NearbyPlace[];
  total: number;
  radius: number;
  searching: boolean;
  isLoading: boolean;
  isFetching: boolean;
  offline: boolean;
  error: Error | null;
  selectedId: string | null;
  /** Hanya diisi saat lokasi pengguna diketahui (untuk jarak di detail). */
  origin: { lat: number; lng: number } | null;
  onSelect: (id: string) => void;
  onRetry: () => void;
}

export function PlaceList({
  accountId,
  places,
  total,
  radius,
  searching,
  isLoading,
  isFetching,
  offline,
  error,
  selectedId,
  origin,
  onSelect,
  onRetry,
}: PlaceListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const favoriteBatch = places.map(({ id }) => id);

  useEffect(() => {
    if (!selectedId) return;
    const item = listRef.current?.querySelector<HTMLElement>(
      `#place-card-${selectedId}`,
    );
    if (!item) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    item.scrollIntoView({
      block: "nearest",
      behavior: reduced ? "auto" : "smooth",
    });
  }, [selectedId]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p
        className="border-b border-border px-4 py-2 text-xs text-muted"
        aria-live="polite"
      >
        {offline
          ? "Kamu sedang offline."
          : isLoading
            ? "Memuat tempat terdekat…"
            : searching
              ? `${formatNumber(total)} hasil pencarian`
              : `${formatNumber(total)} tempat dalam ${formatDistanceMeters(radius)}`}
        {isFetching && !isLoading ? " · memperbarui…" : ""}
      </p>

      {offline && !places.length ? (
        <p className="p-4 text-sm text-muted">
          Sambungkan kembali internet untuk memuat tempat makan.
        </p>
      ) : error ? (
        <div
          role="alert"
          className="m-4 rounded-md border border-danger/30 bg-danger/5 p-4 text-sm"
        >
          <p className="font-semibold text-danger">Gagal memuat data</p>
          <p className="mt-1 text-muted">{error.message}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex min-h-11 items-center rounded-md bg-primary-500 px-4 text-sm font-semibold text-inverse hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
          >
            Coba lagi
          </button>
        </div>
      ) : isLoading ? (
        <div className="space-y-3 p-4" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-md bg-surface"
            />
          ))}
        </div>
      ) : places.length === 0 ? (
        <div className="p-6 text-center">
          <p className="text-sm font-semibold">
            Belum ada tempat makan yang cocok.
          </p>
          <p className="mt-1 text-xs text-muted">
            Coba ganti filter atau pilih area lain di peta.
          </p>
        </div>
      ) : (
        <ul
          ref={listRef}
          className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
        >
          {places.map((place) => (
            <PlaceCard
              key={place.id}
              place={place}
              accountId={accountId}
              favoriteBatch={favoriteBatch}
              selected={place.id === selectedId}
              detailHref={
                origin
                  ? `/place/${place.id}?lat=${origin.lat}&lng=${origin.lng}`
                  : `/place/${place.id}`
              }
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
