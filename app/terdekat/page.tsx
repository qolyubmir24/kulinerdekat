import type { Metadata } from "next";

import { NearbyExplorer } from "@/components/places/NearbyExplorer";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getVerifiedAccount } from "@/lib/auth/account";
import {
  explorerParamsFromRecord,
  parseExplorerParams,
} from "@/lib/explorer-url";

export const metadata: Metadata = { title: "Kuliner terdekat" };

export default async function NearbyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = explorerParamsFromRecord(await searchParams);
  const initial = parseExplorerParams(params);
  const account = await getVerifiedAccount().catch(() => null);
  return (
    <div className="flex min-h-dvh flex-col bg-cream lg:h-dvh">
      <SiteHeader current="/terdekat" />
      <NearbyExplorer
        key={params.toString()}
        initial={initial}
        locateOnStart={params.get("locate") === "1"}
        accountId={account?.id ?? null}
      />
    </div>
  );
}
