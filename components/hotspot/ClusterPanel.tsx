"use client";

import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { ClusterNearby } from "@/components/hotspot/ClusterNearby";
import { fetchHotspotDetail, type Hotspot } from "@/lib/api/hotspots";
import { formatNumber } from "@/lib/geo/format";

export function ClusterPanel({
  cluster,
  runId,
  onClose,
  focusHeading,
}: {
  cluster: Hotspot;
  runId: string;
  onClose: () => void;
  focusHeading: boolean;
}) {
  const [showNearby, setShowNearby] = useState(false);
  const headingRef = useCallback(
    (heading: HTMLHeadingElement | null) => {
      if (focusHeading) heading?.focus();
    },
    [focusHeading],
  );
  const query = useQuery({
    queryKey: ["hotspot-detail", runId, cluster.cluster_id],
    queryFn: ({ signal }) => fetchHotspotDetail(cluster.cluster_id, signal),
  });

  const detail = query.data?.meta.run_id === runId ? query.data.data : null;
  const metrics = [
    { label: "Tempat makan", value: formatNumber(cluster.poi_count, 0) },
    {
      label: "Kepadatan",
      value: `${formatNumber(cluster.density_per_km2)} POI/km²`,
    },
    {
      label: "Kategori dominan",
      value: cluster.dominant_category?.label ?? "Tidak tersedia",
    },
  ];

  return (
    <section
      aria-labelledby="cluster-title"
      className="mt-4 border-t border-border pt-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="cluster-title"
          ref={headingRef}
          tabIndex={-1}
          className="rounded-sm text-lg font-bold focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          {cluster.label}
        </h2>
        <button
          type="button"
          aria-label="Tutup rincian klaster"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-md text-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <dl className="mt-1 space-y-2 rounded-md bg-surface px-3 py-2 text-sm">
        {metrics.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        aria-expanded={showNearby}
        onClick={() => setShowNearby((visible) => !visible)}
        className="mt-3 min-h-11 w-full rounded-md bg-primary-500 px-3 text-sm font-semibold text-inverse hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
      >
        {showNearby ? "Sembunyikan tempat terdekat" : "Lihat 20 tempat di sini"}
      </button>
      {showNearby && <ClusterNearby centroid={cluster.centroid} />}
      <div className="mt-4 text-sm">
        <h3 className="font-semibold">Tempat unggulan</h3>
        {detail ? (
          detail.top_places.length === 0 ? (
            <p className="mt-1 text-muted">
              Belum ada tempat unggulan di klaster ini.
            </p>
          ) : (
            <ul className="mt-1 divide-y divide-border">
              {detail.top_places.map((place) => (
                <li key={place.id}>
                  <Link
                    href={`/place/${place.id}`}
                    className="flex min-h-11 items-center justify-between gap-2 rounded-sm py-1 hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
                  >
                    <span>{place.name}</span>
                    {place.rating.count > 0 && (
                      <span
                        className="shrink-0 text-muted"
                        title={`${formatNumber(place.rating.count, 0)} ulasan`}
                      >
                        ★ {formatNumber(place.rating.avg)}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : query.fetchStatus === "paused" ? (
          <p role="status" className="mt-1 text-muted">
            Kamu sedang offline.
          </p>
        ) : query.isPending ? (
          <div role="status" className="mt-2 space-y-2">
            <span className="sr-only">Memuat tempat unggulan…</span>
            <div
              aria-hidden="true"
              className="h-5 w-3/4 rounded bg-surface motion-safe:animate-pulse"
            />
          </div>
        ) : query.isError ? (
          <>
            <p role="status" className="mt-1 text-muted">
              Gagal memuat tempat unggulan.
            </p>
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="min-h-11 rounded-md px-2 font-semibold text-primary-700 underline focus-visible:outline-2 focus-visible:outline-primary-500"
            >
              Coba lagi
            </button>
          </>
        ) : (
          <p role="status" className="mt-1 text-muted">
            Rincian klaster ini sudah berubah. Muat ulang halaman untuk melihat
            hasil analisis terbaru.
          </p>
        )}
      </div>
    </section>
  );
}
