// 404 global — PRD F5: tautan kembali ke peta.
import { MapPinOff } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <MapPinOff aria-hidden="true" className="h-10 w-10 text-muted" />
      <h1 className="text-xl font-bold">Tempat tidak ditemukan</h1>
      <p className="max-w-sm text-sm text-muted">
        Tempat ini mungkin sudah tidak aktif, atau tautannya salah.
      </p>
      <Link
        href="/terdekat"
        className="mt-2 inline-flex min-h-11 items-center rounded-md bg-primary-500 px-4 text-sm font-semibold text-inverse hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      >
        Kembali ke peta
      </Link>
    </main>
  );
}
