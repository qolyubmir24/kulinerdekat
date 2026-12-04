"use client";

// Provider client-side (TanStack Query) — AGENTS.md §5.1: fetching lewat
// TanStack Query, bukan useEffect. QueryClient dibuat sekali per mount.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { Toasts } from "@/components/ui/Toasts";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <Toasts>{children}</Toasts>
    </QueryClientProvider>
  );
}
