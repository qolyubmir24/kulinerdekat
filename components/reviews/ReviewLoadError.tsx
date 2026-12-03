"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function ReviewLoadError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [offline, setOffline] = useState(false);

  return (
    <div role="status" className="mt-4 text-sm">
      <p className="text-muted">
        {offline
          ? "Kamu sedang offline. Sambungkan internet untuk memuat ulasan."
          : "Daftar ulasan belum dapat dimuat."}
      </p>
      <button
        type="button"
        className="min-h-11 rounded-md font-semibold text-primary-700 underline focus-visible:outline-2 focus-visible:outline-primary-500"
        disabled={pending}
        onClick={() => {
          setOffline(!navigator.onLine);
          if (navigator.onLine) startTransition(() => router.refresh());
        }}
      >
        {pending ? "Memuat ulasan…" : "Coba lagi"}
      </button>
    </div>
  );
}
