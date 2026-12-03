import { Heart, Star } from "lucide-react";
import Link from "next/link";

import type { FavoritePageData } from "@/lib/api/favorites";
import { formatAnalysisTime, formatNumber } from "@/lib/geo/format";

export function FavoriteRow({
  item,
  disabled,
  onRemove,
}: {
  item: FavoritePageData["data"][number];
  disabled: boolean;
  onRemove: (id: string) => void;
}) {
  const { place, created_at } = item;
  return (
    <li className="flex items-center gap-2 rounded-lg border border-border bg-bg p-3 shadow-sm sm:gap-4 sm:p-4">
      <div className="min-w-0 flex-1">
        <Link
          href={`/place/${place.id}`}
          className="flex min-h-11 items-center rounded-sm font-semibold break-words hover:underline focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          {place.name}
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span>{place.category.label}</span>
          {place.rating.count > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star
                aria-hidden="true"
                size={14}
                className="fill-primary-500 text-primary-500"
              />{" "}
              {formatNumber(place.rating.avg)} (
              {formatNumber(place.rating.count)})
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-muted">
          Disimpan{" "}
          <time dateTime={created_at}>{formatAnalysisTime(created_at)}</time>
        </p>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onRemove(place.id)}
        aria-label={`Hapus ${place.name} dari favorit`}
        className="grid size-11 shrink-0 place-items-center rounded-md text-danger hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-60"
      >
        <Heart aria-hidden="true" size={20} className="fill-current" />
      </button>
    </li>
  );
}
