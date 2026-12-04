"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
      <h1 className="font-display text-3xl font-bold text-primary-700">
        Halaman belum bisa dibuka
      </h1>
      <p role="alert" className="mt-3 text-muted">
        Periksa koneksimu, lalu coba muat halaman lagi.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="min-h-11 rounded-lg bg-primary-700 px-4 font-semibold text-inverse focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Coba lagi
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center px-3 font-semibold underline"
        >
          Ke beranda
        </Link>
      </div>
    </main>
  );
}
