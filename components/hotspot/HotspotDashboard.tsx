"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import { ClusterPanel } from "@/components/hotspot/ClusterPanel";
import { StatsStrip } from "@/components/hotspot/StatsStrip";
import { MapView } from "@/components/map/MapView";
import { hotspotsOptions, type Hotspot } from "@/lib/api/hotspots";
import { MAP_CENTER, MAP_ZOOM_DEFAULT } from "@/lib/config";

export function HotspotDashboard() {
  const { data } = useQuery(hotspotsOptions);
  const [selection, setSelection] = useState<{
    id: number;
    runId: string;
    focusHeading: boolean;
  } | null>(null);
  const [focus, setFocus] = useState<Hotspot["centroid"] | null>(null);
  const picker = useRef<HTMLSelectElement>(null);
  const selected =
    data?.meta.run_id === selection?.runId
      ? data?.data.find((cluster) => cluster.cluster_id === selection?.id)
      : undefined;

  const selectCluster = useCallback((cluster: Hotspot, runId: string) => {
    setSelection({ id: cluster.cluster_id, runId, focusHeading: true });
  }, []);

  function dismissCluster() {
    setSelection(null);
    picker.current?.focus();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <section
        aria-label="Peta kawasan kuliner"
        className="h-[52dvh] min-h-80 shrink-0 lg:h-auto lg:min-h-0 lg:min-w-0 lg:flex-1"
      >
        <MapView
          center={MAP_CENTER}
          zoom={MAP_ZOOM_DEFAULT}
          focus={focus}
          hotspot={{
            selectedId: selected?.cluster_id,
            onSelect: selectCluster,
          }}
        />
      </section>
      <aside
        aria-label="Pilihan kawasan kuliner"
        className="min-w-0 border-t border-border px-4 py-3 lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0 xl:w-96"
      >
        {data && data.data.length > 0 ? (
          <>
            <label
              htmlFor="hotspot-cluster"
              className="block text-sm font-semibold"
            >
              Pilih kawasan
            </label>
            <select
              id="hotspot-cluster"
              ref={picker}
              value={selected?.cluster_id ?? ""}
              onChange={(event) => {
                const value = event.target.value;
                const cluster =
                  value === ""
                    ? undefined
                    : data.data.find(
                        ({ cluster_id }) => cluster_id === Number(value),
                      );
                if (cluster) {
                  setFocus({ ...cluster.centroid });
                  setSelection({
                    id: cluster.cluster_id,
                    runId: data.meta.run_id,
                    focusHeading: false,
                  });
                } else {
                  setSelection(null);
                }
              }}
              className="mt-1 min-h-11 w-full rounded-md border border-border bg-bg px-2 text-sm focus-visible:outline-2 focus-visible:outline-primary-500"
            >
              <option value="">Pilih kawasan</option>
              {data.data.map((cluster) => (
                <option key={cluster.cluster_id} value={cluster.cluster_id}>
                  {cluster.label}
                </option>
              ))}
            </select>
            {selected ? (
              <ClusterPanel
                key={`${data.meta.run_id}:${selected.cluster_id}`}
                cluster={selected}
                runId={data.meta.run_id}
                onClose={dismissCluster}
                focusHeading={selection?.focusHeading ?? false}
              />
            ) : (
              <p className="mt-3 text-sm text-muted">
                Pilih lingkaran di peta untuk melihat tempat makan di kawasan
                tersebut.
              </p>
            )}
            <details className="mt-3 border-t border-border">
              <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-primary-700">
                Daftar kawasan
              </summary>
              <ul className="divide-y divide-border">
                {data.data.map((cluster) => (
                  <li key={cluster.cluster_id}>
                    <button
                      type="button"
                      onClick={() => selectCluster(cluster, data.meta.run_id)}
                      className="min-h-11 w-full rounded px-2 text-left text-sm text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-primary-700"
                    >
                      {cluster.label}
                    </button>
                  </li>
                ))}
              </ul>
            </details>
            <p className="mt-4 text-xs text-muted">
              Nama kawasan ©{" "}
              <a
                className="underline"
                href="https://www.openstreetmap.org/copyright"
              >
                OpenStreetMap contributors
              </a>
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">
            Rincian akan tampil saat kawasan tersedia.
          </p>
        )}
        <details className="mt-3 border-t border-border pt-1">
          <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-primary-700">
            Ringkasan peta
          </summary>
          <StatsStrip />
        </details>
      </aside>
    </div>
  );
}
