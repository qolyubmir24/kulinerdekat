import Link from "next/link";

const pages = [
  { href: "/", label: "Terdekat" },
  { href: "/hotspot", label: "Hotspot" },
  { href: "/tentang", label: "Tentang" },
] as const;

export function SiteHeader({
  current,
}: {
  current: (typeof pages)[number]["href"];
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-bg px-3 sm:px-4 lg:h-16">
      <span className="text-lg font-bold tracking-tight">KulinerDekat</span>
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
            className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500 aria-[current=page]:bg-primary-50 aria-[current=page]:text-primary-700 sm:px-3"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
