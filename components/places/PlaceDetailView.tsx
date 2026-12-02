// Isi halaman detail tempat — PRD F5, DESIGN §3.4. Server component.
import {
  ExternalLink,
  Globe,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Star,
} from "lucide-react";
import Link from "next/link";

import { MiniMap } from "@/components/map/MiniMap";
import type { PlaceDetail } from "@/lib/api/place-detail";
import { CATEGORY_MARKER_COLORS } from "@/lib/categories";
import { formatDistanceMeters, formatNumber } from "@/lib/geo/format";

import { HoursSchedule } from "./HoursSchedule";

const SOURCE_LABELS: Record<string, string> = {
  overture: "Overture Maps",
  osm: "OpenStreetMap",
  manual: "Input manual",
};

function websiteHost(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function PlaceDetailView({ place }: { place: PlaceDetail }) {
  const hasRating = place.rating.count > 0;
  const price = place.price_level
    ? "Rp".repeat(Math.min(place.price_level, 4))
    : null;
  const mapsHref = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  const favoriteHref = `/masuk?next=${encodeURIComponent(
    `/place/${place.id}`
  )}`;
  const host = place.website ? websiteHost(place.website) : null;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-5 lg:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-medium">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor:
                  CATEGORY_MARKER_COLORS[place.category.slug] ??
                  "var(--color-cat-lainnya)",
              }}
            />
            {place.category.label}
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight lg:text-3xl">
            {place.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {place.address ?? "Alamat tidak tersedia"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary-500 px-4 text-sm font-semibold text-inverse hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
          >
            <Navigation aria-hidden="true" className="h-4 w-4" />
            Rute
          </a>
          <Link
            href={favoriteHref}
            aria-label={`Simpan ${place.name} ke favorit (butuh masuk)`}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-4 text-sm font-semibold hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
          >
            <Heart aria-hidden="true" className="h-4 w-4" />
            Simpan
          </Link>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {place.is_open_now !== null && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              place.is_open_now
                ? "bg-success/10 text-success"
                : "bg-danger/10 text-danger"
            }`}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-current"
            />
            {place.is_open_now ? "Buka sekarang" : "Tutup"}
          </span>
        )}

        {hasRating ? (
          <span className="inline-flex items-center gap-1.5">
            <Star
              aria-hidden="true"
              className="h-4 w-4 fill-primary-500 text-primary-500"
            />
            <span className="font-semibold">
              {formatNumber(place.rating.avg)}
            </span>
            <span className="text-muted">
              ({formatNumber(place.rating.count, 0)} ulasan)
            </span>
          </span>
        ) : (
          <span className="text-muted">Belum ada ulasan</span>
        )}

        {place.distance_m !== null && (
          <span className="inline-flex items-center gap-1 text-muted">
            <MapPin aria-hidden="true" className="h-4 w-4" />
            {formatDistanceMeters(place.distance_m)} dari lokasi kamu
          </span>
        )}

        {price && <span className="text-muted">{price}</span>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section aria-labelledby="hours-heading">
            <h2 id="hours-heading" className="mb-2 text-base font-semibold">
              Jadwal buka
            </h2>
            <HoursSchedule hours={place.hours} />
          </section>

          <section aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="mb-2 text-base font-semibold">
              Kontak
            </h2>
            {place.phone || place.website ? (
              <ul className="space-y-1 text-sm">
                {place.phone && (
                  <li>
                    <a
                      href={`tel:${place.phone.replace(/\s+/g, "")}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <Phone
                        aria-hidden="true"
                        className="h-4 w-4 text-muted"
                      />
                      {place.phone}
                    </a>
                  </li>
                )}
                {place.website && (
                  <li>
                    <a
                      href={place.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <Globe
                        aria-hidden="true"
                        className="h-4 w-4 text-muted"
                      />
                      {host ?? place.website}
                      <ExternalLink
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-muted"
                      />
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">
                Kontak belum tersedia.
              </p>
            )}
          </section>

          <section aria-labelledby="reviews-heading">
            <h2 id="reviews-heading" className="mb-2 text-base font-semibold">
              Ulasan pengguna
            </h2>
            {hasRating ? (
              <p className="text-sm text-muted">
                Rating {formatNumber(place.rating.avg)} dari{" "}
                {formatNumber(place.rating.count, 0)} ulasan pengguna
                KulinerDekat.
              </p>
            ) : (
              <p className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-muted">
                Belum ada ulasan.{" "}
                <Link
                  href={`/masuk?next=${encodeURIComponent(
                    `/place/${place.id}`
                  )}`}
                  className="font-medium text-primary-700 hover:underline"
                >
                  Masuk
                </Link>{" "}
                untuk menulis ulasan pertama.
              </p>
            )}
          </section>

          <p className="text-xs text-muted">
            Sumber data: {SOURCE_LABELS[place.source.name] ?? place.source.name}
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-base font-semibold">Lokasi</h2>
          <div className="h-56 overflow-hidden rounded-lg border border-border lg:h-64">
            <MiniMap
              lat={place.lat}
              lng={place.lng}
              name={place.name}
              category={place.category.slug}
            />
          </div>
          <a
            href={mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            Buka di Google Maps
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </main>
  );
}
