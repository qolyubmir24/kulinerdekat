"use client";

import { useQuery } from "@tanstack/react-query";
import { svg, type SVG } from "leaflet";
import { useMemo, useState } from "react";
import { GeoJSON, Pane, useMap, useMapEvents } from "react-leaflet";

import { HotspotLabel } from "@/components/map/HotspotLabel";
import { MapLayerFeedback } from "@/components/map/MapLayerFeedback";
import {
  hotspotsOptions,
  type Hotspot,
  type Hotspots,
} from "@/lib/api/hotspots";

type SelectHotspot = (cluster: Hotspot, runId: string) => void;
const outlinePane = "hotspot-outlines";

function HotspotOutlines({
  hotspots,
  onSelect,
  selectedId,
  renderer,
}: {
  hotspots: Hotspots;
  onSelect?: SelectHotspot;
  selectedId?: number;
  renderer?: SVG;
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
    <>
      <GeoJSON
        key={hotspots.meta.run_id}
        data={outlines}
        interactive={Boolean(onSelect)}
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
  const selectable = Boolean(onSelect);
  // SVG hit-testing on the stroke leaves the Canvas grid underneath clickable.
  const renderer = useMemo(
    () => (selectable ? svg({ pane: outlinePane }) : undefined),
    [selectable],
  );
  const query = useQuery({ ...hotspotsOptions, enabled: visible });
  let message: string | undefined;
  let retry: (() => void) | undefined;
  if (visible) {
    if (query.fetchStatus === "paused" && !query.data)
      message = "Kamu sedang offline.";
    else if (query.isPending) message = "Memuat klaster hotspot…";
    else if (query.isError && !query.data) {
      message = query.error.message;
      retry = () => void query.refetch();
    } else if (!query.data?.data.length) message = "Belum ada klaster hotspot.";
  }

  return (
    <>
      <Pane name={outlinePane} style={{ zIndex: 450, pointerEvents: "none" }}>
        {visible && !message && query.data && (
          <HotspotOutlines
            hotspots={query.data}
            onSelect={onSelect}
            selectedId={selectedId}
            renderer={renderer}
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
