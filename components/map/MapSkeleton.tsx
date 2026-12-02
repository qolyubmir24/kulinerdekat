// Placeholder peta selama bundle Leaflet dimuat — DESIGN §4.10.
export function MapSkeleton() {
  return (
    <div
      className="flex h-full w-full items-center justify-center bg-surface"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-2 text-muted">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary-500" />
        <span className="text-sm">Memuat peta…</span>
      </div>
    </div>
  );
}
