export default function FavoritesLoading() {
  return (
    <main
      aria-busy="true"
      className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Favorit saya
      </h1>
      <p role="status" className="mt-2 text-sm text-muted">
        Memuat daftar favorit…
      </p>
      <div
        aria-hidden="true"
        className="mt-5 space-y-3 motion-safe:animate-pulse"
      >
        <div className="h-24 rounded-lg bg-surface" />
        <div className="h-24 rounded-lg bg-surface" />
        <div className="h-24 rounded-lg bg-surface" />
      </div>
    </main>
  );
}
