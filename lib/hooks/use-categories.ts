"use client";

// Kategori dari API (cache 1 jam) — API.md §3.7.
import { useQuery } from "@tanstack/react-query";

import {
  fetchCategories,
  type CategoriesResponse,
} from "@/lib/api/categories";

export function useCategories() {
  return useQuery<CategoriesResponse, Error>({
    queryKey: ["categories"],
    queryFn: ({ signal }) => fetchCategories(signal),
    staleTime: 60 * 60_000,
    gcTime: 60 * 60_000,
    retry: 1,
  });
}
