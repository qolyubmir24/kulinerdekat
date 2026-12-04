import type { Metadata } from "next";

import { Providers } from "@/app/providers";
import { HotspotDashboard } from "@/components/hotspot/HotspotDashboard";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getProtectedPageAccount } from "@/lib/auth/account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kawasan kuliner Jogja" };

export default async function HotspotPage() {
  const account = await getProtectedPageAccount("/hotspot");
  if (!account) throw new Error("Layanan akun belum dapat dihubungi.");
  return (
    <Providers>
      <div className="flex min-h-dvh flex-col bg-bg lg:h-dvh">
        <SiteHeader current="/hotspot" />
        <main className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 border-b border-border bg-primary-50 px-4 py-3 lg:px-6">
            <h1 className="font-display text-2xl font-bold tracking-tight text-primary-700">
              Kawasan kuliner Jogja
            </h1>
            <p className="text-sm text-muted">
              Semakin pekat lingkarannya, semakin rapat pilihan tempat makan di
              kawasan itu.
            </p>
            <div
              className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-muted"
              role="group"
              aria-label="Skala kepadatan tempat makan"
            >
              <span>Lebih renggang</span>
              <span className="flex gap-1" aria-hidden="true">
                <span className="size-3 rounded-full border border-kawasan-4/35 bg-kawasan-1" />
                <span className="size-3 rounded-full bg-kawasan-2" />
                <span className="size-3 rounded-full bg-kawasan-3" />
                <span className="size-3 rounded-full bg-kawasan-4" />
              </span>
              <span>Lebih rapat</span>
            </div>
          </div>
          <HotspotDashboard />
        </main>
      </div>
    </Providers>
  );
}
