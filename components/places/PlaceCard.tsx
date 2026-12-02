"use client";

// Kartu satu POI — DESIGN.md §4.1, PRD F2.
import { Star } from "lucide-react";

import type { NearbyPlace } from "@/lib/api/nearby";
import { CATEGORY_MARKER_COLORS } from "@/lib/categories";
import { formatDistanceMeters, formatNumber } from "@/lib/geo/format";

export interface PlaceCardProps {
  place: NearbyPlace;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function PlaceCard({ place, selected, onSelect }: PlaceCardProps) {
  const hasRating = place.rating.count > 0;
  const price = place.price_level
    ? "Rp".repeat(Math.min(place.price_level, 4))
    : null;

  return (
    <li id={`place-card-${place.id}`}>
      <button
        type="button"
        onClick={() => onSelect(place.id)}
        aria-current={selected ? "true" : undefined}
        className={`min-h-24 w-full rounded-md border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ${
          selected
            ? "border-primary-500 bg-primary-50/60 ring-2 ring-primary-500/30"
            : "border-border bg-bg hover:shadow-md"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="truncate text-sm font-semibold">{place.name}</span>
          <span className="shrink-0 text-sm font-semibold tabular-nums">
            {formatDistanceMeters(place.distance_m)}
          </span>
        </div>

        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor:
                  CATEGORY_MARKER_COLORS[place.category.slug] ??
                  "var(--color-cat-lainnya)",
              }}
            />
            {place.category.label}
          </span>
          <span aria-hidden="true">·</span>
          {hasRating ? (
            <span className="inline-flex items-center gap-1">
              <Star
                aria-hidden="true"
                className="h-3.5 w-3.5 fill-primary-500 text-primary-500"
              />
              {formatNumber(place.rating.avg)} ({place.rating.count})
            </span>
          ) : (
            <span>Belum ada ulasan</span>
          )}
          {price && (
            <>
              <span aria-hidden="true">·</span>
              <span>{price}</span>
            </>
          )}
        </p>

        <p className="mt-1 truncate text-xs text-muted">
          {place.address ?? "Alamat tidak tersedia"}
        </p>

        {place.is_open_now !== null && (
          <p className="mt-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                place.is_open_now
                  ? "bg-success/10 text-success"
                  : "bg-danger/10 text-danger"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-current"
              />
              {place.is_open_now ? "Buka" : "Tutup"}
            </span>
          </p>
        )}
      </button>
    </li>
  );
}
