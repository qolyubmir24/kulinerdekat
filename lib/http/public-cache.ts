export function publicCacheHeaders(request: Request, policy: string) {
  return {
    // ID korelasi yang dikirim pemanggil berlaku untuk responsnya sendiri.
    "Cache-Control": request.headers.has("x-request-id")
      ? "private, no-store"
      : `public, ${policy}`,
    Vary: "X-Request-ID",
  };
}
