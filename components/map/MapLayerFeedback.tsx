"use client";

import { DomEvent } from "leaflet";

const positions = { grid: "top-3", hotspots: "top-24", markers: "top-44" };

export function MapLayerFeedback({
  message,
  onRetry,
  position = "grid",
}: {
  message: string;
  onRetry?: () => void;
  position?: keyof typeof positions;
}) {
  return (
    <div
      ref={(node) => {
        if (node) DomEvent.disableClickPropagation(node);
      }}
      className={`absolute left-14 z-[800] max-w-[calc(100%-11rem)] rounded-md border border-border bg-bg px-3 py-2 text-xs text-text shadow-sm ${positions[position]}`}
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
