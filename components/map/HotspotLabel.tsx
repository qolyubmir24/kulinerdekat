"use client";

import { divIcon } from "leaflet";
import { useMemo } from "react";
import { Marker, Tooltip } from "react-leaflet";

import type { Hotspot } from "@/lib/api/hotspots";
import { formatNumber } from "@/lib/geo/format";

export function HotspotLabel({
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
        {cluster.label} · {formatNumber(cluster.poi_count, 0)} tempat makan
      </Tooltip>
    </Marker>
  );
}
