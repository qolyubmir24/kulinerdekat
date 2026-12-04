import {
  ArrowRight,
  ArrowUpRight,
  Coffee,
  Crosshair,
  MapPin,
  Sandwich,
  Store,
  Utensils,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { SiteHeader } from "@/components/ui/SiteHeader";
import { getAccountName } from "@/lib/auth/account";
import { authPageHref } from "@/lib/auth/redirect";

const categories = [
  { label: "Restoran", slug: "restoran", Icon: Utensils, tint: "bg-cream" },
  { label: "Kedai kopi", slug: "kafe", Icon: Coffee, tint: "bg-primary-100" },
  { label: "Warung", slug: "warung", Icon: Store, tint: "bg-accent-soft" },
  { label: "Cepat saji", slug: "cepat_saji", Icon: Sandwich, tint: "bg-cream" },
] as const;

const actionClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-4";

export async function LandingPage() {
  const accountName = await getAccountName();
  const featureHref = (destination: string) =>
    accountName ? destination : authPageHref("/masuk", destination);
  return (
    <div className="min-h-dvh bg-cream">
      <SiteHeader current="/" accountName={accountName} />
      <main>
        <section className="relative isolate overflow-hidden bg-primary-500 text-inverse">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-40 -z-10 size-[min(62rem,110vw)] rounded-full border border-butter/25 ring-[2rem] ring-butter/10"
          />
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-7 sm:py-13 lg:grid-cols-[.9fr_1.1fr] lg:gap-12 lg:px-10 lg:py-15">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full border border-butter/50 px-3 py-1.5 text-sm font-semibold text-butter">
                <MapPin className="size-4" aria-hidden="true" />
                Jelajahi kuliner Jogja
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.8rem,6.3vw,5.6rem)] leading-[.96] font-extrabold tracking-[-.055em]">
                Makan enak,
                <br />
                nggak harus <span className="text-butter">jauh.</span>
              </h1>
              <p className="mt-5 max-w-[34ch] text-base leading-relaxed text-cream/90 sm:text-lg">
                Temukan tempat makan dan kedai kopi terdekat, atau lihat kawasan
                Jogja yang punya banyak pilihan buat makan dan nongkrong.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  href={featureHref("/terdekat?locate=1")}
                  prefetch={false}
                  className={`${actionClass} bg-butter text-primary-700 hover:bg-cream focus-visible:outline-butter`}
                >
                  <Crosshair className="size-4" aria-hidden="true" />
                  Cari kuliner terdekat
                </Link>
                <Link
                  href={featureHref("/hotspot")}
                  prefetch={false}
                  className={`${actionClass} border border-cream/60 text-inverse hover:bg-inverse/10 focus-visible:outline-butter`}
                >
                  Lihat kawasan kuliner{" "}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              {!accountName && (
                <p className="mt-3 text-sm text-cream/90">
                  Masuk atau daftar untuk mulai menjelajah.
                </p>
              )}
            </div>
            <figure className="relative isolate mx-auto w-full max-w-2xl pb-3 pl-2 sm:pb-5 sm:pl-4">
              <div
                aria-hidden="true"
                className="absolute inset-y-0 right-2 left-0 -z-10 rounded-[32px] bg-accent-500 sm:rounded-[46px]"
              />
              <div className="relative aspect-[5/4] overflow-hidden rounded-[32px] border-4 border-butter bg-accent-600 shadow-lg sm:rounded-[46px]">
                <Image
                  src="/kuliner-jogja-hero.webp"
                  alt="Sepiring gudeg Jogja dengan nasi, telur, ayam, dan sambal"
                  fill
                  priority
                  sizes="(min-width: 1280px) 610px, (min-width: 1024px) 50vw, 92vw"
                  className="object-cover"
                />
                <figcaption className="absolute right-3 bottom-3 rounded-full bg-primary-700 px-3 py-1.5 text-xs font-semibold text-inverse sm:right-5 sm:bottom-5">
                  Gudeg Jogja
                </figcaption>
              </div>
            </figure>
          </div>
        </section>
        <section className="bg-butter">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-7 sm:py-10 lg:px-10">
            <h2 className="font-display text-3xl font-bold tracking-tight text-primary-700 sm:text-4xl">
              Lagi pengen makan apa?
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {categories.map(({ label, slug, Icon, tint }) => (
                <Link
                  key={slug}
                  href={featureHref(`/terdekat?categories=${slug}`)}
                  prefetch={false}
                  className={`flex min-h-14 items-center gap-2 rounded-2xl px-3 py-3 font-semibold text-primary-700 shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 ${tint}`}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-500 text-inverse">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span>{label}</span>
                  <ArrowUpRight
                    className="ml-auto hidden size-4 shrink-0 sm:block"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        </section>
        <section className="bg-primary-100">
          <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:px-7 lg:grid-cols-2 lg:gap-12 lg:px-10 lg:py-12">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-primary-700 sm:text-4xl">
                Cari kawasan yang banyak pilihan.
              </h2>
              <p className="mt-2 max-w-[45ch] text-muted">
                Cek lingkaran di peta. Warna yang lebih pekat menunjukkan tempat
                makan dan kafe yang lebih rapat.
              </p>
              <Link
                href={featureHref("/hotspot")}
                prefetch={false}
                className={`${actionClass} mt-4 bg-primary-500 text-inverse hover:bg-primary-600 focus-visible:outline-primary-700`}
              >
                Buka peta kuliner{" "}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <figure className="relative aspect-[2.55] overflow-hidden rounded-[24px] border-4 border-cream bg-cream shadow-sm">
              <Image
                src="/peta-jogja.svg"
                alt=""
                fill
                sizes="(min-width: 1024px) 47vw, 94vw"
                className="object-cover"
                unoptimized
              />
              <span
                aria-hidden="true"
                className="absolute top-[26%] left-[18%] size-[16%] h-auto aspect-square rounded-full bg-kawasan-1/80"
              />
              <span
                aria-hidden="true"
                className="absolute top-[45%] left-[43%] size-[15%] h-auto aspect-square rounded-full bg-kawasan-2/80"
              />
              <span
                aria-hidden="true"
                className="absolute top-[18%] left-[67%] size-[17%] h-auto aspect-square rounded-full bg-kawasan-4/80"
              />
              <figcaption className="absolute right-2 bottom-2 rounded-md bg-cream px-2 py-1 text-[11px] text-muted">
                Ilustrasi ·{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  className="underline"
                >
                  © OpenStreetMap
                </a>
              </figcaption>
            </figure>
          </div>
        </section>
      </main>
      <footer className="bg-primary-700 text-cream">
        <div className="mx-auto max-w-7xl px-4 py-5 text-sm font-semibold sm:px-7 lg:px-10">
          KulinerDekat
        </div>
      </footer>
    </div>
  );
}
