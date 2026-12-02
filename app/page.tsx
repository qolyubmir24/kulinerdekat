import { Suspense } from "react";

import { NearbyExplorer } from "@/components/places/NearbyExplorer";

export default function HomePage() {
  // PRD F1–F3: peta sebagai kanvas utama, daftar sebagai pendamping.
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4 lg:h-16">
        <span className="text-lg font-bold tracking-tight">KulinerDekat</span>
        <span className="hidden text-xs text-muted sm:block">
          Temukan yang dekat, pahami yang ramai.
        </span>
      </header>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-muted">
            Memuat…
          </div>
        }
      >
        <NearbyExplorer />
      </Suspense>
    </div>
  );
}
