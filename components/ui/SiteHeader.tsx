import Link from "next/link";

import { UserMenu } from "@/components/auth/UserMenu";

const pages = [
  { href: "/", label: "Terdekat" },
  { href: "/hotspot", label: "Hotspot" },
  { href: "/tentang", label: "Tentang" },
] as const;

export function SiteHeader({
  current,
}: {
  current: (typeof pages)[number]["href"] | "/profil" | "/favorit";
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-bg px-3 sm:px-4 lg:h-16">
      <span className="text-base font-bold tracking-tight sm:text-lg">
        KulinerDekat
      </span>
      {current === "/" && (
        <span className="hidden text-xs text-muted sm:block">
          Temukan yang dekat, pahami yang ramai.
        </span>
      )}
      <nav aria-label="Navigasi utama" className="flex items-center gap-1">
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
        <UserMenu current={current} />
      </nav>
    </header>
  );
}
