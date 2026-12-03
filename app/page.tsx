import { Suspense } from "react";

import { NearbyExplorer } from "@/components/places/NearbyExplorer";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getVerifiedAccount } from "@/lib/auth/account";

export default async function HomePage() {
  const account = await getVerifiedAccount().catch(() => null);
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
        <NearbyExplorer accountId={account?.id ?? null} />
      </Suspense>
    </div>
  );
}
