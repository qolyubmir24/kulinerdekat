"use client";

import { useQuery } from "@tanstack/react-query";
import { divIcon } from "leaflet";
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
import { fetchHotspots } from "@/lib/api/hotspots";
import { formatNumber } from "@/lib/geo/format";

type Hotspots = Awaited<ReturnType<typeof fetchHotspots>>;
type Hotspot = Hotspots["data"][number];

function hotspotText(cluster: { label: string; poi_count: number }) {
  return `${cluster.label} · ${formatNumber(cluster.poi_count, 0)} tempat makan`;
}

function HotspotLabel({ cluster }: { cluster: Hotspot }) {
  const icon = useMemo(() => {
    const content = document.createElement("span");
    content.textContent = cluster.label;
    content.className =
      "inline-block -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-sm border border-density-accent/30 bg-bg px-1.5 py-0.5 text-xs font-semibold text-density-accent shadow-sm";
    return divIcon({
      html: content,
      className: "kd-hotspot-label",
      iconSize: [0, 0],
    });
  }, [cluster.label]);

  return (
    <Marker
      position={[cluster.centroid.lat, cluster.centroid.lng]}
      icon={icon}
      title={cluster.label}
      autoPanOnFocus={false}
      eventHandlers={{ click: (event) => event.target.openTooltip() }}
    >
      <Tooltip direction="top" offset={[0, -10]}>
        {hotspotText(cluster)}
      </Tooltip>
    </Marker>
  );
}

function HotspotOutlines({ hotspots }: { hotspots: Hotspots }) {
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
        properties: { label: cluster.label, poi_count: cluster.poi_count },
      })),
    }),
    [hotspots.data],
  );

  return (
    <Pane
      name="hotspot-outlines"
      style={{ zIndex: 450, pointerEvents: "none" }}
    >
      <GeoJSON
        key={hotspots.meta.run_id}
        data={outlines}
        style={{
          color: outlineColor,
          weight: 2,
          dashArray: "6 4",
          interactive: false,
        }}
      />
      {viewport.zoom >= 13 &&
        hotspots.data
          .filter(({ centroid }) =>
            viewport.bounds.contains([centroid.lat, centroid.lng]),
          )
          .map((cluster) => (
            <HotspotLabel key={cluster.cluster_id} cluster={cluster} />
          ))}
    </Pane>
  );
}

export function HotspotLayer({ gridVisible }: { gridVisible: boolean }) {
  const query = useQuery({
    queryKey: ["hotspot-clusters"],
    queryFn: ({ signal }) => fetchHotspots(signal),
    staleTime: 5 * 60 * 1000,
  });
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
  return <HotspotOutlines hotspots={query.data} />;
}
