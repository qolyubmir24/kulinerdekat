import { Suspense } from "react";

import { NearbyExplorer } from "@/components/places/NearbyExplorer";
import { SiteHeader } from "@/components/ui/SiteHeader";

export default function HomePage() {
  // PRD F1–F3: peta sebagai kanvas utama, daftar sebagai pendamping.
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg">
      <SiteHeader current="/" />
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
