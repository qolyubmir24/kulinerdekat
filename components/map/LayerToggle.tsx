"use client";

import { Flame, Layers, MapPin } from "lucide-react";

const layers = [
  {
    id: "markers",
    label: "Marker",
    icon: MapPin,
    description: "Tampilkan pin tempat makan",
  },
  {
    id: "grid",
    label: "Kepadatan",
    icon: Layers,
    description: "Tampilkan grid kepadatan tempat makan",
  },
  {
    id: "hotspots",
    label: "Hotspot",
    icon: Flame,
    description: "Tampilkan lingkaran kawasan kuliner",
  },
] as const;

export type MapLayer = (typeof layers)[number]["id"];
export type MapLayerVisibility = Record<MapLayer, boolean>;

export function LayerToggle({
  visible,
  onToggle,
  compact = false,
}: {
  visible: MapLayerVisibility;
  onToggle: (layer: MapLayer) => void;
  compact?: boolean;
}) {
  const buttons = (
    <div
      role="group"
      aria-label="Layer peta"
      className="flex flex-col divide-y divide-border"
    >
      {layers.map(({ id, label, icon: Icon, description }) => (
        <button
          key={id}
          type="button"
          aria-pressed={visible[id]}
          title={description}
          onClick={() => onToggle(id)}
          className="relative flex min-h-11 items-center gap-2 px-3 text-xs font-semibold text-text first:rounded-t-lg last:rounded-b-lg hover:bg-surface focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-primary-500 aria-pressed:bg-primary-50 aria-pressed:text-primary-700"
        >
          <Icon aria-hidden="true" size={16} />
          {label}
        </button>
      ))}
    </div>
  );
  const placement =
    "absolute right-3 top-3 z-[1000] rounded-lg border border-border bg-bg shadow-md";
  return compact ? (
    <details className={placement}>
      <summary className="min-h-11 cursor-pointer content-center rounded-lg px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-primary-500">
        Tampilan peta
      </summary>
      {buttons}
    </details>
  ) : (
    <div className={placement}>{buttons}</div>
  );
}
