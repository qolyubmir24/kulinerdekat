"use client";

import { DomEvent } from "leaflet";

export function MapLayerFeedback({
  message,
  onRetry,
  lower = false,
}: {
  message: string;
  onRetry?: () => void;
  lower?: boolean;
}) {
  return (
    <div
      ref={(node) => {
        if (node) DomEvent.disableClickPropagation(node);
      }}
      className={`absolute left-14 z-[800] max-w-[calc(100%-11rem)] rounded-md border border-border bg-bg px-3 py-2 text-xs text-text shadow-sm ${lower ? "top-24" : "top-3"}`}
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
