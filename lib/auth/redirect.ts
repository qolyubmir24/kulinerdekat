const localOrigin = "https://kulinerdekat.invalid";

function hasUnsafeCharacters(value: string): boolean {
  return Array.from(value).some(
    (char) =>
      char === "\\" || char.charCodeAt(0) <= 32 || char.charCodeAt(0) === 127,
  );
}

export function safeNext(value: string | null | undefined): string {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    hasUnsafeCharacters(value)
  )
    return "/";

  try {
    const url = new URL(value, localOrigin);
    const decodedPath = decodeURIComponent(url.pathname);
    if (
      url.origin !== localOrigin ||
      decodedPath.startsWith("//") ||
      hasUnsafeCharacters(decodedPath) ||
      /^\/(?:masuk|daftar|auth\/callback)\/?$/i.test(decodedPath)
    )
      return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

export function authCallbackUrl(next: string): string {
  const value =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:3000");
  const site = new URL(value);
  if (
    site.href !== `${site.origin}/` ||
    (site.protocol !== "https:" &&
      !(
        site.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(site.hostname)
      ))
  ) {
    throw new Error("Konfigurasi URL situs tidak valid.");
  }
  const callback = new URL("/auth/callback", site);
  callback.searchParams.set("next", safeNext(next));
  return callback.href;
}

export function authPageHref(
  path: "/masuk" | "/daftar",
  next: string,
  mode?: "magic",
): string {
  const params = new URLSearchParams();
  const destination = safeNext(next);
  if (destination !== "/") params.set("next", destination);
  if (mode) params.set("mode", mode);
  return params.size ? `${path}?${params}` : path;
}
