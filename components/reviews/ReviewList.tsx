import { Star } from "lucide-react";
import Link from "next/link";

import { ReviewLoadError } from "@/components/reviews/ReviewLoadError";
import {
  formatAnalysisTime,
  formatNumber,
  formatRelativeTime,
} from "@/lib/geo/format";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import type { getVerifiedAccount } from "@/lib/auth/account";
import type { PlaceDetailQuery } from "@/lib/validation/places";
import { listReviews } from "@/lib/reviews/reviews";
import { REVIEW_PAGE_SIZE, REVIEW_RATINGS } from "@/lib/validation/reviews";

const paginationClass =
  "inline-flex min-h-11 items-center rounded-md border border-border px-3 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500";

export function ReviewListLoading() {
  return (
    <div role="status" className="mt-4 space-y-2">
      <span className="sr-only">Memuat daftar ulasan…</span>
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          aria-hidden="true"
          className="h-14 rounded-md bg-surface motion-safe:animate-pulse"
        />
      ))}
    </div>
  );
}

export async function ReviewList({
  placeId,
  page,
  coordinates,
  account,
}: {
  placeId: string;
  page: number;
  coordinates: PlaceDetailQuery;
  account: Awaited<ReturnType<typeof getVerifiedAccount>>;
}) {
  const client = account?.supabase ?? getSupabasePublicClient();
  const offset = (page - 1) * REVIEW_PAGE_SIZE;
  const result = await listReviews(client, placeId, account?.id, {
    limit: REVIEW_PAGE_SIZE,
    offset,
    sort: "recent",
  }).catch(() => null);
  if (!result) return <ReviewLoadError />;

  const { data, total, summary } = result;
  const distributionTotal = REVIEW_RATINGS.reduce(
    (sum, rating) => sum + summary[rating],
    0,
  );
  const lastPage = Math.max(1, Math.ceil(total / REVIEW_PAGE_SIZE));
  const now = Date.now();

  function href(target: number) {
    const params = new URLSearchParams();
    if (coordinates.lat !== undefined && coordinates.lng !== undefined) {
      params.set("lat", String(coordinates.lat));
      params.set("lng", String(coordinates.lng));
    }
    if (target > 1) params.set("review_page", String(target));
    const query = params.size ? `?${params}` : "";
    return `/place/${placeId}${query}#review-list-heading`;
  }

  return (
    <div className="mt-4 space-y-4">
      {total > 0 && (
        <dl
          aria-label="Distribusi rating"
          className="space-y-1 rounded-md border border-border bg-surface p-3"
        >
          {REVIEW_RATINGS.toReversed().map((rating) => (
            <div
              key={rating}
              className="grid grid-cols-[auto_1fr_auto] items-center gap-3 text-sm"
            >
              <dt>{rating} bintang</dt>
              <dd className="contents">
                <span
                  aria-hidden="true"
                  className="h-2 overflow-hidden rounded-full bg-border"
                >
                  <span
                    className="block h-full rounded-full bg-primary-600"
                    style={{
                      width: `${distributionTotal ? (summary[rating] / distributionTotal) * 100 : 0}%`,
                    }}
                  />
                </span>
                <span className="text-right tabular-nums">
                  {formatNumber(summary[rating], 0)}
                  <span className="sr-only"> ulasan</span>
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {page > lastPage ? (
        <div>
          <p className="mb-2 text-sm text-muted">
            Halaman ulasan ini sudah kosong.
          </p>
          <Link
            href={href(lastPage)}
            prefetch={false}
            className={paginationClass}
          >
            Kembali ke halaman ulasan terakhir
          </Link>
        </div>
      ) : total === 0 ? (
        <p className="text-sm text-muted">
          Jadilah yang pertama memberi rating.
        </p>
      ) : (
        <ol className="divide-y divide-border rounded-md border border-border bg-bg">
          {data.map((review) => (
            <li key={review.id} className="min-w-0 space-y-2 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                <p className="min-w-0 text-sm font-semibold wrap-anywhere">
                  {review.author.display_name}
                  {review.is_mine && (
                    <span className="ml-2 text-xs font-normal text-muted">
                      (Kamu)
                    </span>
                  )}
                </p>
                <time
                  dateTime={review.created_at}
                  title={formatAnalysisTime(review.created_at)}
                  className="text-xs text-muted"
                >
                  {formatRelativeTime(review.created_at, now)}
                </time>
              </div>
              <p className="flex items-center gap-1 text-sm">
                <Star
                  aria-hidden="true"
                  className="size-4 fill-primary-500 text-primary-700"
                />
                <span>{review.rating} dari 5 bintang</span>
              </p>
              {review.body && (
                <p className="text-sm whitespace-pre-wrap wrap-anywhere">
                  {review.body}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
      {lastPage > 1 && page <= lastPage && (
        <nav
          aria-label="Paginasi ulasan"
          className="flex flex-wrap items-center gap-2"
        >
          {page > 1 && (
            <Link
              href={href(page - 1)}
              prefetch={false}
              className={paginationClass}
            >
              Sebelumnya
            </Link>
          )}
          <p className="text-sm text-muted">
            Halaman {formatNumber(page, 0)} dari {formatNumber(lastPage, 0)}
          </p>
          {page < lastPage && (
            <Link
              href={href(page + 1)}
              prefetch={false}
              className={paginationClass}
            >
              Berikutnya
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
