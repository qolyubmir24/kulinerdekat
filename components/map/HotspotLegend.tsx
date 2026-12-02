"use client";

import { DomEvent } from "leaflet";

import type { GridPage } from "@/lib/api/grid";
import { TIMEZONE } from "@/lib/config";
import { formatNumber } from "@/lib/geo/format";
import { gridDensityRanges } from "@/lib/geo/grid-density";

const bands = [
  { label: "Sepi ekstrem", fill: "bg-density-1" },
  { label: "Sepi", fill: "bg-density-2" },
  { label: "Normal", fill: "bg-density-3" },
  { label: "Padat", fill: "bg-density-4" },
  { label: "Hotspot", fill: "bg-density-5" },
] as const;

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIMEZONE,
});

function formatRange(min: number, max: number | null) {
  const start = formatNumber(min, 0);
  if (max === null) return `≥ ${start} POI`;
  if (min > max) return null;
  if (min === max) return `${start} POI`;
  return `${start}–${formatNumber(max, 0)} POI`;
}

export function HotspotLegend({ meta }: { meta: GridPage["meta"] }) {
  const ranges = gridDensityRanges(meta.thresholds);

  return (
    <details
      open
      ref={(node) => {
        if (node) DomEvent.disableClickPropagation(node);
      }}
      className="absolute bottom-6 left-3 z-[700] w-56 max-w-[calc(100%-5.5rem)] rounded-lg border border-border bg-bg text-xs text-text shadow-md"
    >
      <summary className="min-h-11 cursor-pointer content-center rounded-lg px-3 font-semibold focus-visible:outline-2 focus-visible:outline-primary-500">
        Kepadatan per sel {formatNumber(meta.cell_size_m, 0)} m
      </summary>
      <ul className="space-y-1 px-3" aria-label="Lima tingkat kepadatan">
        {bands.map(({ label, fill }, index) => {
          const range = formatRange(ranges[index].min, ranges[index].max);
          return (
            <li key={label} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`size-3 shrink-0 rounded-sm border border-text/20 ${fill}`}
              />
              <span>{label}</span>
              <span className="ml-auto tabular-nums text-muted">
                {range ?? (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">
                      Tidak ada rentang tersendiri
                    </span>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="px-3 pb-2 pt-2 text-muted">
        Overture + OSM
        <br />
        Dihitung {dateFormat.format(new Date(meta.computed_at))} WIB
      </p>
    </details>
  );
}
