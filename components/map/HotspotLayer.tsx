"use client";

import { useQuery } from "@tanstack/react-query";
import { divIcon, svg } from "leaflet";
import { useMemo, useState } from "react";
import {
  GeoJSON,
  Marker,
  Pane,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";

import { MapLayerFeedback } from "@/components/map/MapLayerFeedback";
import {
  hotspotsOptions,
  type Hotspot,
  type Hotspots,
} from "@/lib/api/hotspots";
import { formatNumber } from "@/lib/geo/format";

type SelectHotspot = (cluster: Hotspot, runId: string) => void;
const outlinePane = "hotspot-outlines";

function hotspotText(cluster: { label: string; poi_count: number }) {
  return `${cluster.label} · ${formatNumber(cluster.poi_count, 0)} tempat makan`;
}

function HotspotLabel({
  cluster,
  onSelect,
}: {
  cluster: Hotspot;
  onSelect?: () => void;
}) {
  const selectable = Boolean(onSelect);
  const icon = useMemo(() => {
    const content = document.createElement("span");
    content.textContent = cluster.label;
    content.className =
      "inline-block whitespace-nowrap rounded-sm border border-density-accent/30 bg-bg px-1.5 py-0.5 text-xs font-semibold text-density-accent shadow-sm";
    const target = document.createElement("span");
    target.className = selectable
      ? "inline-flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
      : "inline-block -translate-x-1/2 -translate-y-1/2";
    target.append(content);
    return divIcon({
      html: target,
      className: "kd-hotspot-label",
      iconSize: [0, 0],
    });
  }, [cluster.label, selectable]);

  return (
    <Marker
      position={[cluster.centroid.lat, cluster.centroid.lng]}
      icon={icon}
      title={cluster.label}
      autoPanOnFocus={false}
      eventHandlers={{
        click: (event) => {
          if (onSelect) onSelect();
          else event.target.openTooltip();
        },
      }}
    >
      <Tooltip direction="top" offset={[0, -10]}>
        {hotspotText(cluster)}
      </Tooltip>
    </Marker>
  );
}

function HotspotOutlines({
  hotspots,
  onSelect,
  selectedId,
}: {
  hotspots: Hotspots;
  onSelect?: SelectHotspot;
  selectedId?: number;
}) {
  const map = useMap();
  const [viewport, setViewport] = useState(() => ({
    bounds: map.getBounds(),
    zoom: map.getZoom(),
  }));
  function updateViewport() {
    setViewport({ bounds: map.getBounds(), zoom: map.getZoom() });
  }
  useMapEvents({ moveend: updateViewport, resize: updateViewport });

  const outlineColor = getComputedStyle(map.getContainer())
    .getPropertyValue("--color-density-accent")
    .trim();
  const selectable = Boolean(onSelect);
  // SVG hit-testing on the stroke leaves the Canvas grid underneath clickable.
  const renderer = useMemo(
    () => (selectable ? svg({ pane: outlinePane }) : undefined),
    [selectable],
  );
  const outlines = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: hotspots.data.map((cluster) => ({
        type: "Feature" as const,
        id: cluster.cluster_id,
        geometry: {
          type: "MultiLineString" as const,
          coordinates: cluster.geom.coordinates.flat(),
        },
        properties: cluster,
      })),
    }),
    [hotspots.data],
  );

  return (
    <Pane name={outlinePane} style={{ zIndex: 450, pointerEvents: "none" }}>
      <GeoJSON
        key={hotspots.meta.run_id}
        data={outlines}
        interactive={selectable}
        bubblingMouseEvents={false}
        style={(feature) => ({
          renderer,
          color: outlineColor,
          weight:
            selectedId === feature?.id && selectedId !== undefined ? 4 : 2,
          dashArray:
            selectedId === feature?.id && selectedId !== undefined
              ? undefined
              : "6 4",
        })}
        onEachFeature={
          onSelect
            ? (feature, layer) => {
                layer.on("click", () =>
                  onSelect(feature.properties, hotspots.meta.run_id),
                );
              }
            : undefined
        }
      />
      {viewport.zoom >= 13 &&
        hotspots.data
          .filter(({ centroid }) =>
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
    </Pane>
  );
}

export function HotspotLayer({
  gridVisible,
  onSelect,
  selectedId,
}: {
  gridVisible: boolean;
  onSelect?: SelectHotspot;
  selectedId?: number;
}) {
  const query = useQuery(hotspotsOptions);
  if (query.fetchStatus === "paused" && !query.data)
    return (
      <MapLayerFeedback lower={gridVisible} message="Kamu sedang offline." />
    );
  if (query.isPending)
    return (
      <MapLayerFeedback lower={gridVisible} message="Memuat klaster hotspot…" />
    );
  if (query.isError && !query.data) {
    return (
      <MapLayerFeedback
        lower={gridVisible}
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data?.data.length)
    return (
      <MapLayerFeedback
        lower={gridVisible}
        message="Belum ada klaster hotspot."
      />
    );
  return (
    <HotspotOutlines
      hotspots={query.data}
      onSelect={onSelect}
      selectedId={selectedId}
    />
  );
}
