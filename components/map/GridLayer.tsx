"use client";

import { useQuery } from "@tanstack/react-query";
import type { Map } from "leaflet";
import { useMemo, useState } from "react";
import { GeoJSON, Pane, useMap, useMapEvents } from "react-leaflet";

import { HotspotLegend } from "@/components/map/HotspotLegend";
import { MapLayerFeedback } from "@/components/map/MapLayerFeedback";
import { fetchGrid, type GridCell, type GridPage } from "@/lib/api/grid";
import { CATEGORY_LABELS, isCategorySlug } from "@/lib/categories";
import { formatNumber } from "@/lib/geo/format";
import { gridDensityLevel, gridViewportBbox } from "@/lib/geo/grid-density";

const gridPane = "density-grid";
const cellStatus = {
  hotspot: "Hotspot",
  normal: "Netral",
  quiet: "Sepi",
} as const;

function viewportBbox(map: Map) {
  const bounds = map.getBounds();
  return gridViewportBbox({
    minLng: bounds.getWest(),
    minLat: bounds.getSouth(),
    maxLng: bounds.getEast(),
    maxLat: bounds.getNorth(),
  });
}

function cellTooltip(cell: GridCell) {
  const category = cell.dominant_category;
  const label =
    category && isCategorySlug(category)
      ? CATEGORY_LABELS[category]
      : "Tidak tersedia";
  const content = document.createElement("div");
  for (const text of [
    `${formatNumber(cell.poi_count, 0)} tempat makan`,
    `Kategori dominan: ${label}`,
    `Status: ${cellStatus[cell.class]}`,
  ]) {
    const line = document.createElement("div");
    line.textContent = text;
    content.append(line);
  }
  return content;
}

function GridPolygons({
  grid,
  bbox,
  zoom,
}: {
  grid: GridPage;
  bbox: string;
  zoom: number;
}) {
  const map = useMap();
  const colors = useMemo(() => {
    const style = getComputedStyle(map.getContainer());
    return {
      border: style.getPropertyValue("--color-text").trim(),
      fills: [1, 2, 3, 4, 5].map((level) =>
        style.getPropertyValue(`--color-density-${level}`).trim(),
      ),
    };
  }, [map]);

  return (
    <GeoJSON
      key={`${grid.meta.run_id}:${bbox}`}
      data={grid.data}
      style={(feature) => ({
        bubblingMouseEvents: false,
        color: colors.border,
        weight: zoom >= 14 ? 0.5 : 0,
        fill: true,
        fillColor:
          colors.fills[
            gridDensityLevel(
              feature?.properties.poi_count ?? 0,
              grid.meta.thresholds,
            ) - 1
          ],
        fillOpacity: 0.55,
      })}
      onEachFeature={(feature, layer) => {
        layer.bindTooltip(() => cellTooltip(feature.properties));
        layer.on("click", (event) => layer.openTooltip(event.latlng));
      }}
    />
  );
}

export function GridLayer({ visible }: { visible: boolean }) {
  const map = useMap();
  const [viewport, setViewport] = useState(() => ({
    bbox: viewportBbox(map),
    zoom: map.getZoom(),
  }));
  function updateViewport() {
    const bbox = viewportBbox(map);
    const zoom = map.getZoom();
    setViewport((current) =>
      current.bbox === bbox && current.zoom === zoom ? current : { bbox, zoom },
    );
  }
  useMapEvents({ moveend: updateViewport, resize: updateViewport });

  const { bbox, zoom } = viewport;
  const query = useQuery({
    queryKey: ["density-grid", bbox],
    queryFn: ({ signal }) => fetchGrid(bbox ?? "", signal),
    enabled: visible && bbox !== null,
    staleTime: 5 * 60 * 1000,
  });

  let message: string | undefined;
  let retry: (() => void) | undefined;
  if (visible) {
    if (bbox === null) message = "Area ini di luar wilayah analisis.";
    else if (query.fetchStatus === "paused" && !query.data)
      message = "Kamu sedang offline.";
    else if (query.isPending) message = "Memuat grid kepadatan…";
    else if (query.isError && !query.data) {
      message = query.error.message;
      retry = () => void query.refetch();
    } else if (!query.data?.data.features.length)
      message = "Tidak ada sel grid di area ini.";
  }
  const grid = visible && !message ? query.data : undefined;

  return (
    <>
      <Pane name={gridPane} style={{ zIndex: 350 }}>
        {grid && bbox && <GridPolygons grid={grid} bbox={bbox} zoom={zoom} />}
      </Pane>
      {grid && <HotspotLegend meta={grid.meta} />}
      {message && <MapLayerFeedback message={message} onRetry={retry} />}
    </>
  );
}
