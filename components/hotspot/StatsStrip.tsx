"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { fetchHotspotStats } from "@/lib/api/hotspots";
import { formatAnalysisTime, formatNumber } from "@/lib/geo/format";

export function StatsStrip() {
  const query = useQuery({
    queryKey: ["hotspot-stats"],
    queryFn: ({ signal }) => fetchHotspotStats(signal),
  });

  if (!query.data) {
    if (query.fetchStatus === "paused") {
      return (
        <p role="status" className="mt-2 text-sm text-muted">
          Kamu sedang offline. Statistik belum tersedia.
        </p>
      );
    }
    if (query.isPending) {
      return (
        <div role="status" className="mt-2 flex flex-wrap gap-3">
          <span className="sr-only">Memuat statistik hotspot…</span>
          {Array.from({ length: 5 }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="h-5 w-24 rounded bg-surface motion-safe:animate-pulse"
            />
          ))}
        </div>
      );
    }
    if (query.isError) {
      return (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          <p role="status" className="text-muted">
            Gagal memuat statistik hotspot.
          </p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="min-h-11 rounded-md px-2 font-semibold text-primary-700 underline focus-visible:outline-2 focus-visible:outline-primary-500"
          >
            Coba lagi
          </button>
        </div>
      );
    }
    return (
      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
        <p role="status" className="text-muted">
          Analisis hotspot belum tersedia.
        </p>
        <Link
          href="/tentang"
          className="inline-flex min-h-11 items-center rounded-md px-2 font-semibold text-primary-700 underline focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          Baca metode analisis
        </Link>
      </div>
    );
  }

  const stats = query.data;
  const metrics = [
    { label: "Tempat makan", value: formatNumber(stats.total_places, 0) },
    { label: "Sel hotspot", value: formatNumber(stats.hotspot_cells, 0) },
    { label: "Sel sepi", value: formatNumber(stats.quiet_cells, 0) },
    { label: "Klaster", value: formatNumber(stats.clusters, 0) },
    { label: "Luas klaster", value: `${formatNumber(stats.area_km2, 2)} km²` },
  ];

  return (
    <section
      aria-label="Ringkasan statistik hotspot"
      className="mt-2 flex flex-wrap items-baseline gap-x-6 gap-y-2"
    >
      <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {metrics.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-row-reverse items-baseline gap-1.5"
          >
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted">
        Dihitung{" "}
        <time dateTime={stats.computed_at}>
          {formatAnalysisTime(stats.computed_at)}
        </time>
      </p>
    </section>
  );
}
