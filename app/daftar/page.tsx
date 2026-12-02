import type { Metadata } from "next";
import { AuthScreen, type AuthSearch } from "@/components/auth/AuthScreen";

export const metadata: Metadata = { title: "Daftar" };

export default function DaftarPage({
  searchParams,
}: {
  searchParams: AuthSearch;
}) {
  return <AuthScreen signup searchParams={searchParams} />;
}
