"use client";

// Filter kategori + toggle "Buka sekarang" — DESIGN §4.2, PRD F3.
import { Clock } from "lucide-react";

import type { CategoryDto } from "@/lib/api/categories";
import {
  CATEGORY_LABELS,
  CATEGORY_MARKER_COLORS,
  CATEGORY_SLUGS,
  type CategorySlug,
} from "@/lib/categories";
import { formatNumber } from "@/lib/geo/format";

export interface CategoryChipsProps {
  categories: CategoryDto[] | undefined;
  selected: CategorySlug[];
  openOnly: boolean;
  resultLabel: string;
  onToggle: (slug: CategorySlug) => void;
  onReset: () => void;
  onToggleOpen: () => void;
}

const CHIP_BASE =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2";
const CHIP_IDLE = "border-border bg-bg hover:bg-surface";
const CHIP_ACTIVE = "border-primary-500 bg-primary-50 text-primary-700";

export function CategoryChips({
  categories,
  selected,
  openOnly,
  resultLabel,
  onToggle,
  onReset,
  onToggleOpen,
}: CategoryChipsProps) {
  const items =
    categories && categories.length > 0
      ? categories.map((category) => ({
          slug: category.slug,
          label: category.label,
          count: category.place_count,
          color: category.color,
        }))
      : CATEGORY_SLUGS.map((slug) => ({
          slug,
          label: CATEGORY_LABELS[slug],
          count: null as number | null,
          color: CATEGORY_MARKER_COLORS[slug],
        }));

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold">Filter</h2>
        <span className="text-xs text-muted" aria-live="polite">
          {resultLabel}
        </span>
      </div>

      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        <button
          type="button"
          onClick={onReset}
          aria-pressed={selected.length === 0}
          className={`${CHIP_BASE} ${
            selected.length === 0 ? CHIP_ACTIVE : CHIP_IDLE
          }`}
        >
          Semua
        </button>

        {items.map((item) => {
          const active = selected.includes(item.slug);
          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => onToggle(item.slug)}
              aria-pressed={active}
              className={`${CHIP_BASE} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.label}
              {item.count !== null && (
                <span className="tabular-nums text-[11px] text-muted">
                  {formatNumber(item.count)}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onToggleOpen}
          aria-pressed={openOnly}
          className={`${CHIP_BASE} ${openOnly ? CHIP_ACTIVE : CHIP_IDLE}`}
        >
          <Clock aria-hidden="true" className="h-3.5 w-3.5" />
          Buka sekarang
        </button>
      </div>
    </div>
  );
}
