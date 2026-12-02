// Placeholder /masuk sampai M4 (auth). Menjaga tautan login-gate tidak 404.
import Link from "next/link";

export default function MasukPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 py-10">
      <h1 className="text-2xl font-bold tracking-tight">Masuk</h1>
      <p className="mt-2 text-sm text-muted">
        Fitur akun (masuk, favorit, dan ulasan) sedang disiapkan. Sementara itu
        kamu tetap bisa menjelajah peta dan melihat detail tempat tanpa akun.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-11 w-fit items-center rounded-md bg-primary-500 px-4 text-sm font-semibold text-inverse hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
      >
        Kembali ke peta
      </Link>
    </main>
  );
}
