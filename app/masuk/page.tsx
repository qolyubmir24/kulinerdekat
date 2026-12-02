import type { Metadata } from "next";
import { AuthScreen, type AuthSearch } from "@/components/auth/AuthScreen";

export const metadata: Metadata = { title: "Masuk" };

export default function MasukPage({
  searchParams,
}: {
  searchParams: AuthSearch;
}) {
  return <AuthScreen searchParams={searchParams} />;
}
