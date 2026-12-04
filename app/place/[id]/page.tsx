// Halaman detail tempat — PRD F5. RSC: data diambil langsung dari Postgres.
import { Providers } from "@/app/providers";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PlaceDetailView } from "@/components/places/PlaceDetailView";
import { ReviewSection } from "@/components/reviews/ReviewSection";
import { getVerifiedAccount } from "@/lib/auth/account";
import { getPlaceDetail } from "@/lib/places/detail";
import { placeDetailHref } from "@/lib/places/detail-href";
import { placeDetailQuerySchema, placeIdSchema } from "@/lib/validation/places";
import { reviewPageSchema } from "@/lib/validation/reviews";

// Status buka bergantung waktu sekarang → jangan di-prerender.
export const dynamic = "force-dynamic";

interface PlacePageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PlacePage({
  params,
  searchParams,
}: PlacePageProps) {
  const { id } = await params;

  // Id rusak = tidak ditemukan, bukan 500 (PRD F5).
  if (!placeIdSchema.safeParse(id).success) notFound();

  const rawSearchParams = await searchParams;
  const parsedQuery = placeDetailQuerySchema.safeParse(rawSearchParams);
  const coordinates = parsedQuery.success ? parsedQuery.data : {};
  const reviewPage = reviewPageSchema.safeParse(rawSearchParams.review_page);
  const page = reviewPage.success ? reviewPage.data : 1;

  const account = await getVerifiedAccount().catch(() => null);
  const place = await getPlaceDetail(id, coordinates, account);
  if (!place) notFound();

  return (
    <Providers>
      <div className="min-h-dvh bg-bg">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-bg px-4 lg:h-16">
          <Link
            href="/terdekat"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Kembali ke peta
          </Link>
          <span className="text-sm font-bold tracking-tight">KulinerDekat</span>
        </header>

        <PlaceDetailView
          place={place}
          accountId={account?.id ?? null}
          detailHref={placeDetailHref(place.id, coordinates, page)}
          reviews={
            <Suspense
              fallback={
                <p role="status" className="text-sm text-muted">
                  Memuat ulasan…
                </p>
              }
            >
              <ReviewSection
                placeId={place.id}
                rating={place.rating}
                account={account}
                page={page}
                coordinates={coordinates}
              />
            </Suspense>
          }
        />
      </div>
    </Providers>
  );
}
