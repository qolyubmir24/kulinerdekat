"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import {
  CategoryChips,
  type CategoryChipsProps,
} from "@/components/places/CategoryChips";

export function NearbySearch({
  query,
  onSearch,
  ...categories
}: CategoryChipsProps & {
  query?: string;
  onSearch: (value: string | undefined) => void;
}) {
  const [search, setSearch] = useState(query ?? "");
  const [expanded, setExpanded] = useState(
    categories.selected.length > 0 || categories.openOnly,
  );

  return (
    <div className="border-b border-border px-4 py-3">
      <div className="flex flex-wrap gap-2">
        <form
          className="flex min-w-0 flex-1 items-center rounded-xl border border-border bg-cream px-2"
          onSubmit={(event) => {
            event.preventDefault();
            const value = search.trim();
            if (!value || value.length >= 2) onSearch(value || undefined);
          }}
        >
          <label className="sr-only" htmlFor="nearby-name">
            Cari nama tempat
          </label>
          <input
            id="nearby-name"
            className="min-h-11 min-w-0 flex-1 rounded-md bg-transparent px-1 text-base focus-visible:outline-2 focus-visible:outline-primary-700"
            type="search"
            value={search}
            maxLength={100}
            placeholder="Cari nama tempat…"
            onChange={(event) => {
              setSearch(event.target.value);
              if (!event.target.value.trim() && query) onSearch(undefined);
            }}
          />
          <button
            type="submit"
            aria-label="Cari"
            disabled={search.trim().length === 1}
            className="grid min-h-11 min-w-11 place-items-center rounded-lg text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-700 disabled:opacity-50"
          >
            <Search className="size-5" aria-hidden="true" />
          </button>
        </form>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="nearby-filters"
          onClick={() => setExpanded(!expanded)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-bg px-3 text-sm font-semibold text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-primary-700"
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filter
        </button>
      </div>
      <div id="nearby-filters" hidden={!expanded} className="mt-2">
        <CategoryChips {...categories} />
      </div>
    </div>
  );
}
