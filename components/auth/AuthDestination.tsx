"use client";

import { useEffect } from "react";

export function AuthDestination({ href }: { href: string }) {
  useEffect(() => {
    window.location.replace(href);
  }, [href]);

  return (
    <div className="mt-5 text-sm">
      <p role="status">Kamu sudah masuk. Membuka tujuan…</p>
      <a
        href={href}
        className="inline-flex min-h-11 items-center rounded-sm font-semibold text-primary-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-500"
      >
        Lanjut ke halaman tujuan
      </a>
    </div>
  );
}
