import Link from "next/link";
import { Suspense } from "react";

import { ReviewForm } from "@/components/reviews/ReviewForm";
import { ReviewList, ReviewListLoading } from "@/components/reviews/ReviewList";
import type { getVerifiedAccount } from "@/lib/auth/account";
import { authPageHref } from "@/lib/auth/redirect";
import { formatNumber } from "@/lib/geo/format";
import { placeDetailHref } from "@/lib/places/detail-href";
import { getOwnReview } from "@/lib/reviews/reviews";
import type { PlaceDetailQuery } from "@/lib/validation/places";

export async function ReviewSection({
  placeId,
  rating,
  account,
  page,
  coordinates,
}: {
  placeId: string;
  rating: { avg: number; count: number };
  account: Awaited<ReturnType<typeof getVerifiedAccount>>;
  page: number;
  coordinates: PlaceDetailQuery;
}) {
  const loginHref = authPageHref(
    "/masuk",
    placeDetailHref(placeId, coordinates, page, "reviews-heading"),
  );
  const review =
    account &&
    (await getOwnReview(account.supabase, account.id, placeId).catch(
      () => undefined,
    ));
  return (
    <section aria-labelledby="reviews-heading">
      <h2
        id="reviews-heading"
        tabIndex={-1}
        className="mb-2 scroll-mt-20 text-base font-semibold"
      >
        Ulasan pengguna
      </h2>
      <p className="text-sm text-muted">
        {rating.count
          ? `Rating ${formatNumber(rating.avg)} dari ${formatNumber(rating.count, 0)} ulasan pengguna KulinerDekat.`
          : "Belum ada ulasan."}
      </p>
      {!account ? (
        <Link
          href={loginHref}
          className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold text-primary-700 underline focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          Masuk untuk menulis ulasan
        </Link>
      ) : review === undefined ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          Ulasanmu belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.
        </p>
      ) : (
        <ReviewForm
          key={`${account.id}:${placeId}`}
          placeId={placeId}
          initial={review}
          loginHref={loginHref}
          firstPageHref={
            page > 1
              ? placeDetailHref(placeId, coordinates, 1, "review-list-heading")
              : undefined
          }
        />
      )}
      <h3
        id="review-list-heading"
        tabIndex={-1}
        className="mt-4 scroll-mt-20 text-sm font-semibold"
      >
        Daftar ulasan
      </h3>
      <Suspense key={page} fallback={<ReviewListLoading />}>
        <ReviewList
          placeId={placeId}
          page={page}
          coordinates={coordinates}
          account={account}
        />
      </Suspense>
    </section>
  );
}
