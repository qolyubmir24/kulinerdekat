"use client";

import { useQuery } from "@tanstack/react-query";
import { svg } from "leaflet";
import { useMemo, useState } from "react";
import {
  CircleMarker,
  Pane,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";

import { HotspotLabel } from "@/components/map/HotspotLabel";
import { MapLayerFeedback } from "@/components/map/MapLayerFeedback";
import {
  hotspotsOptions,
  type Hotspot,
  type Hotspots,
} from "@/lib/api/hotspots";
import { formatNumber } from "@/lib/geo/format";

type SelectHotspot = (cluster: Hotspot, runId: string) => void;
const circlePane = "hotspot-circles";

function HotspotCircles({
  hotspots,
  onSelect,
  selectedId,
}: {
  hotspots: Hotspots;
  onSelect?: SelectHotspot;
  selectedId?: number;
}) {
  const map = useMap();
  const renderer = useMemo(() => svg({ pane: circlePane }), []);
  const [viewport, setViewport] = useState(() => ({
    bounds: map.getBounds(),
    zoom: map.getZoom(),
  }));
  function updateViewport() {
    setViewport({ bounds: map.getBounds(), zoom: map.getZoom() });
  }
  useMapEvents({ moveend: updateViewport, resize: updateViewport });

  const palette = useMemo(() => {
    const style = getComputedStyle(map.getContainer());
    return {
      levels: [1, 2, 3, 4].map((level) =>
        style.getPropertyValue(`--color-kawasan-${level}`).trim(),
      ),
      selected: style.getPropertyValue("--color-primary-700").trim(),
    };
  }, [map]);
  const sorted = [...hotspots.data].sort(
    (a, b) => a.density_per_km2 - b.density_per_km2,
  );
  const min = sorted[0]?.density_per_km2 ?? 0;
  const peak = sorted.at(-1)?.density_per_km2 ?? 0;
  const spread = peak - min;

  if (!renderer) return null;

  return (
    <>
      {sorted.map((cluster) => {
        const selected = cluster.cluster_id === selectedId;
        const band =
          spread > 0
            ? Math.min(
                3,
                Math.floor((4 * (cluster.density_per_km2 - min)) / spread),
              )
            : 1;
        const fill = palette.levels[band];
        return (
          <CircleMarker
            key={`${hotspots.meta.run_id}:${cluster.cluster_id}`}
            renderer={renderer}
            center={[cluster.centroid.lat, cluster.centroid.lng]}
            radius={24}
            bubblingMouseEvents={false}
            pathOptions={{
              fillColor: fill,
              fillOpacity: 0.7,
              color: selected ? palette.selected : fill,
              weight: selected ? 4 : 2,
            }}
            eventHandlers={{
              click: (event) => {
                if (onSelect) onSelect(cluster, hotspots.meta.run_id);
                else event.target.openTooltip();
              },
            }}
          >
            <Tooltip direction="top">
              {cluster.label} · {formatNumber(cluster.poi_count, 0)} tempat
              makan
            </Tooltip>
          </CircleMarker>
        );
      })}
      {sorted
        .filter(
          ({ centroid, cluster_id }) =>
            (viewport.zoom >= 14 || cluster_id === selectedId) &&
            viewport.bounds.contains([centroid.lat, centroid.lng]),
        )
        .map((cluster) => (
          <HotspotLabel
            key={cluster.cluster_id}
            cluster={cluster}
            onSelect={
              onSelect
                ? () => onSelect(cluster, hotspots.meta.run_id)
                : undefined
            }
          />
        ))}
    </>
  );
}

export function HotspotLayer({
  visible,
  onSelect,
  selectedId,
}: {
  visible: boolean;
  onSelect?: SelectHotspot;
  selectedId?: number;
}) {
  const query = useQuery({ ...hotspotsOptions, enabled: visible });
  let message: string | undefined;
  let retry: (() => void) | undefined;
  if (visible) {
    if (query.fetchStatus === "paused" && !query.data)
      message = "Kamu sedang offline.";
    else if (query.isPending) message = "Memuat kawasan kuliner…";
    else if (query.isError && !query.data) {
      message = "Peta kawasan kuliner belum bisa dimuat.";
      retry = () => void query.refetch();
    } else if (!query.data?.data.length) message = "Belum ada kawasan kuliner.";
  }

  return (
    <>
      <Pane name={circlePane} style={{ zIndex: 450, pointerEvents: "none" }}>
        {visible && !message && query.data && (
          <HotspotCircles
            hotspots={query.data}
            onSelect={onSelect}
            selectedId={selectedId}
          />
        )}
      </Pane>
      {message && (
        <MapLayerFeedback
          position="hotspots"
          message={message}
          onRetry={retry}
        />
      )}
    </>
  );
}
