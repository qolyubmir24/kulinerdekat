import { redirect } from "next/navigation";

import { LandingPage } from "@/components/landing/LandingPage";
import { explorerParamsFromRecord } from "@/lib/explorer-url";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = explorerParamsFromRecord(await searchParams);
  if (params.size) redirect(`/terdekat?${params}`);
  return <LandingPage />;
}
