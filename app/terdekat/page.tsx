import type { Metadata } from "next";

import { Providers } from "@/app/providers";
import { NearbyExplorer } from "@/components/places/NearbyExplorer";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getProtectedPageAccount } from "@/lib/auth/account";
import {
  explorerParamsFromRecord,
  parseExplorerParams,
} from "@/lib/explorer-url";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kuliner terdekat" };

export default async function NearbyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = explorerParamsFromRecord(await searchParams);
  const query = params.toString();
  const account = await getProtectedPageAccount(
    query ? `/terdekat?${query}` : "/terdekat",
  );
  if (!account) throw new Error("Layanan akun belum dapat dihubungi.");
  const initial = parseExplorerParams(params);
  return (
    <Providers>
      <div className="flex min-h-dvh flex-col bg-cream lg:h-dvh">
        <SiteHeader current="/terdekat" />
        <NearbyExplorer
          key={query}
          initial={initial}
          locateOnStart={params.get("locate") === "1"}
          accountId={account.id}
        />
      </div>
    </Providers>
  );
}
