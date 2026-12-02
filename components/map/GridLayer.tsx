"use client";

import { useQuery } from "@tanstack/react-query";
import { DomEvent, type Map } from "leaflet";
import { useMemo, useState } from "react";
import { GeoJSON, Pane, useMap, useMapEvents } from "react-leaflet";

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

function GridFeedback({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      ref={(node) => {
        if (node) DomEvent.disableClickPropagation(node);
      }}
      className="absolute left-14 top-3 z-[800] max-w-[calc(100%-11rem)] rounded-md border border-border bg-bg px-3 py-2 text-xs text-text shadow-sm"
    >
      <p role="status">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 min-h-11 rounded-md px-2 font-semibold text-primary-700 underline focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function GridLayer() {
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
    enabled: bbox !== null,
    staleTime: 5 * 60 * 1000,
  });

  if (bbox === null)
    return <GridFeedback message="Area ini di luar wilayah analisis." />;
  if (query.fetchStatus === "paused" && !query.data)
    return <GridFeedback message="Kamu sedang offline." />;
  if (query.isPending) return <GridFeedback message="Memuat grid kepadatan…" />;
  if (query.isError && !query.data) {
    return (
      <GridFeedback
        message={query.error.message}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data?.data.features.length)
    return <GridFeedback message="Tidak ada sel grid di area ini." />;

  return (
    <Pane name={gridPane} style={{ zIndex: 350 }}>
      <GridPolygons grid={query.data} bbox={bbox} zoom={zoom} />
    </Pane>
  );
}
