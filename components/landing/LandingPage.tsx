import {
  ArrowDownRight,
  ArrowUpRight,
  Coffee,
  Crosshair,
  Map,
  MapPin,
  Sandwich,
  Store,
  Utensils,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { SiteHeader } from "@/components/ui/SiteHeader";

const categories = [
  { label: "Restoran", slug: "restoran", Icon: Utensils },
  { label: "Kedai kopi", slug: "kafe", Icon: Coffee },
  { label: "Warung", slug: "warung", Icon: Store },
  { label: "Cepat saji", slug: "cepat_saji", Icon: Sandwich },
] as const;
const benefits = [
  { title: "Kuliner lokal", description: "Beragam pilihan", Icon: Utensils },
  {
    title: "Berbasis lokasi",
    description: "Temukan yang terdekat",
    Icon: Crosshair,
  },
  { title: "Eksplorasi bebas", description: "Kenali sudut Jogja", Icon: Map },
] as const;

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-cream">
      <SiteHeader current="/" />
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-7 px-4 py-9 sm:px-7 lg:grid-cols-[1.05fr_1fr] lg:gap-13 lg:px-10 lg:py-16">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-sm font-bold text-accent-600">
              <MapPin className="size-4" aria-hidden="true" />
              Jelajahi kuliner Jogja
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.75rem,6vw,5.25rem)] leading-[.98] font-extrabold tracking-[-.055em] text-primary-500">
              Makan enak,
              <br />
              nggak harus <span className="text-accent-600">jauh.</span>
            </h1>
            <p className="mt-5 max-w-[36ch] text-base leading-relaxed text-muted sm:text-lg">
              Temukan tempat makan, kedai kopi, dan kuliner lokal di sekitarmu.
              Lebih dekat, lebih mudah.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link
                href="/terdekat?locate=1"
                prefetch={false}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-500 px-4 font-semibold text-inverse hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
              >
                <Crosshair className="size-4" aria-hidden="true" />
                Cari kuliner terdekat
              </Link>
              <Link
                href="/hotspot"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-bg px-4 font-semibold text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
              >
                Jelajahi peta{" "}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <figure className="relative isolate mx-auto w-full max-w-xl px-3 py-6">
            <div
              aria-hidden="true"
              className="absolute inset-3 -z-10 rounded-[46%] bg-butter"
            />
            <Image
              src="/peta-jogja.svg"
              alt="Ilustrasi peta jalan Yogyakarta dengan penanda kuliner"
              width={640}
              height={450}
              priority
              className="h-auto w-full rotate-2 rounded-[22px] border-[5px] border-bg shadow-lg"
              unoptimized
            />
            <span className="absolute top-2 right-3 inline-flex items-center gap-1 rounded-xl border border-border bg-bg px-3 py-2 text-sm font-bold text-primary-700 shadow-sm">
              <MapPin className="size-4" aria-hidden="true" />
              Yogyakarta
            </span>
            <span className="absolute bottom-4 left-2 flex items-center gap-2 rounded-xl border border-border bg-bg p-2 text-sm shadow-md">
              <span className="rounded-md bg-accent-soft p-2 text-accent-600">
                <Coffee className="size-4" aria-hidden="true" />
              </span>
              <span>
                <strong className="block text-primary-700">Kopi Jos</strong>
                <span className="text-xs text-muted">Kedai kopi di Jogja</span>
              </span>
            </span>
            <figcaption className="absolute right-3 bottom-2 rounded-sm bg-bg px-1 text-[11px] text-muted">
              Ilustrasi ·{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                className="underline"
              >
                © OpenStreetMap
              </a>
            </figcaption>
          </figure>
        </section>
        <section
          aria-label="Fitur KulinerDekat"
          className="bg-primary-500 text-inverse"
        >
          <ul className="mx-auto grid max-w-7xl grid-cols-3 gap-3 px-4 py-5 sm:px-7 lg:px-10">
            {benefits.map(({ title, description, Icon }) => (
              <li
                key={title}
                className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3"
              >
                <Icon
                  className="size-4 shrink-0 sm:size-5"
                  aria-hidden="true"
                />
                <span>
                  <strong className="block text-xs sm:text-base">
                    {title}
                  </strong>
                  <span className="text-xs sm:text-sm">{description}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="mx-auto max-w-7xl px-4 py-9 sm:px-7 lg:px-10">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Lagi pengen makan apa?
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {categories.map(({ label, slug, Icon }) => (
              <Link
                key={slug}
                href={`/terdekat?categories=${slug}`}
                className="flex min-h-11 items-center gap-2 rounded-xl bg-primary-100 px-3 py-2 font-semibold text-primary-700 even:bg-accent-soft even:text-accent-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
                <ArrowUpRight
                  className="ml-auto hidden size-4 shrink-0 sm:block"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>
        <section className="bg-primary-100">
          <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 py-8 sm:px-7 lg:px-10">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-primary-700 sm:text-4xl">
                Temukan kawasan kuliner yang ramai.
              </h2>
              <p className="mt-2 text-muted">
                Lihat kawasan Jogja dengan banyak pilihan tempat makan dalam
                satu peta.
              </p>
            </div>
            <Link
              href="/hotspot"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-bg px-4 font-semibold text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            >
              Lihat kawasan kuliner{" "}
              <ArrowDownRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-muted sm:px-7 lg:px-10">
        <span>KulinerDekat · Proyek mata kuliah GPS</span>
        <Link
          className="inline-flex min-h-11 items-center underline"
          href="/tentang"
        >
          Tentang proyek
        </Link>
      </footer>
    </div>
  );
}
