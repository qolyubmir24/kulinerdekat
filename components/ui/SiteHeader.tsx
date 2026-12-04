import { Utensils } from "lucide-react";
import Link from "next/link";

import { UserMenu } from "@/components/auth/UserMenu";
import { getAccountName } from "@/lib/auth/account";

const pages = [
  { href: "/terdekat", label: "Terdekat" },
  { href: "/hotspot", label: "Eksplorasi" },
  { href: "/favorit", label: "Tersimpan" },
] as const;

export async function SiteHeader({
  current,
  accountName,
}: {
  current: (typeof pages)[number]["href"] | "/" | "/profil";
  accountName?: string | null;
}) {
  const name = accountName === undefined ? await getAccountName() : accountName;
  return (
    <header className="shrink-0 border-b border-border bg-cream">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 px-4 py-1 sm:px-7 lg:px-10">
        <Link
          href="/"
          aria-label="KulinerDekat, beranda"
          className="flex min-h-11 items-center gap-2 rounded-md font-display text-xl font-extrabold tracking-tight text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-700"
        >
          <span className="rounded-lg bg-primary-500 p-2 text-inverse">
            <Utensils className="size-4" aria-hidden="true" />
          </span>
          <span>
            kuliner<span className="text-accent-600">dekat.</span>
          </span>
        </Link>
        {name && (
          <nav
            aria-label="Navigasi utama"
            className="order-3 flex w-full items-center gap-1 sm:order-none sm:w-auto"
          >
            {pages.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={current === href ? "page" : undefined}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-1.5 text-xs font-semibold text-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500 aria-[current=page]:bg-primary-50 aria-[current=page]:text-primary-700 sm:px-3 sm:text-sm"
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        <UserMenu current={current} name={name} />
      </div>
    </header>
  );
}
