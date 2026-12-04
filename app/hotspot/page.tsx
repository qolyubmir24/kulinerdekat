import type { Metadata } from "next";

import { HotspotDashboard } from "@/components/hotspot/HotspotDashboard";
import { StatsStrip } from "@/components/hotspot/StatsStrip";
import { SiteHeader } from "@/components/ui/SiteHeader";

export const metadata: Metadata = { title: "Hotspot kuliner" };

export default function HotspotPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg lg:h-dvh">
      <SiteHeader current="/hotspot" />
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-border bg-primary-50 px-4 py-3 lg:px-6">
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary-700">
            Hotspot kuliner Yogyakarta
          </h1>
          <p className="text-sm text-muted">
            Warna menunjukkan kepadatan tempat makan, tanpa data jumlah
            pengunjung.
          </p>
          <StatsStrip />
        </div>
        <HotspotDashboard />
      </main>
    </div>
  );
}
