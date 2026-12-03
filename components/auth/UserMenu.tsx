import { CircleUserRound } from "lucide-react";
import Link from "next/link";

import { SignOutForm } from "@/components/auth/SignOutForm";
import { authPageHref } from "@/lib/auth/redirect";
import { getAccountName } from "@/lib/auth/account";

export async function UserMenu({ current }: { current: string }) {
  const name = await getAccountName();
  if (!name) {
    return (
      <Link
        href={authPageHref("/masuk", current)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-primary-500 sm:px-3 sm:text-sm"
      >
        Masuk
      </Link>
    );
  }

  return (
    <details className="relative">
      <summary
        aria-label="Menu akun"
        className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold text-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500 [&::-webkit-details-marker]:hidden"
      >
        <CircleUserRound size={20} aria-hidden="true" />
        <span className="hidden max-w-32 truncate lg:block">{name}</span>
      </summary>
      <div className="absolute right-0 top-full z-[1100] w-56 rounded-lg border border-border bg-bg p-2 shadow-md">
        <p className="break-words px-2 py-2 text-sm font-semibold">{name}</p>
        <Link
          href="/profil"
          aria-current={current === "/profil" ? "page" : undefined}
          className="flex min-h-11 items-center rounded-md px-2 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500 aria-[current=page]:text-primary-700"
        >
          Profil saya
        </Link>
        <Link
          href="/favorit"
          aria-current={current === "/favorit" ? "page" : undefined}
          className="flex min-h-11 items-center rounded-md px-2 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500 aria-[current=page]:text-primary-700"
        >
          Favorit saya
        </Link>
        <SignOutForm />
      </div>
    </details>
  );
}
