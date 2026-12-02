import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { config, middleware } from "@/middleware";

vi.hoisted(async () => {
  // Next menyediakan global ini saat server berjalan, tetapi Vitest berjalan di luar server.
  const { AsyncLocalStorage } = await import("node:async_hooks");
  Object.defineProperty(globalThis, "AsyncLocalStorage", {
    value: AsyncLocalStorage,
    configurable: true,
    writable: true,
  });
});

const cookieName = "sb-kuliner-test-auth-token";
const user = {
  id: "61ce132a-d28b-46cd-a87c-e40713c79265",
  aud: "authenticated",
};

function session(expiresAt: number, refreshToken: string) {
  const base64 = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return {
    access_token: `${base64({ alg: "HS256", typ: "JWT" })}.${base64({ sub: user.id, exp: expiresAt })}.dGVzdA`,
    refresh_token: refreshToken,
    expires_at: expiresAt,
    expires_in: 3600,
    token_type: "bearer",
    user,
  };
}

function requestWithExpiredSession() {
  const expired = session(
    Math.floor(Date.now() / 1000) - 3600,
    "expired-test-token",
  );
  const value = `base64-${Buffer.from(JSON.stringify(expired)).toString("base64url")}`;
  return new NextRequest("http://localhost/hotspot", {
    headers: {
      cookie: `${cookieName}.0=${value.slice(0, 120)}; ${cookieName}.1=${value.slice(120)}; ui=compact`,
    },
  });
}

describe("refresh sesi Supabase di middleware", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://kuliner-test.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key-test");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("melewatkan request anonim atau cookie non-sesi", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const request = new NextRequest("http://localhost/tentang", {
      headers: {
        cookie: `${cookieName}-code-verifier=test; sb-proyek-lain-auth-token=test`,
      },
    });
    const response = await middleware(request);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(response.headers.has("cache-control")).toBe(false);
  });

  it("meneruskan sesi baru ke request dan respons serta membersihkan chunk lama", async () => {
    const renewed = session(
      Math.floor(Date.now() / 1000) + 3600,
      "new-test-token",
    );
    const fetchMock = vi.fn((input: string | URL) => {
      if (String(input).endsWith("/token?grant_type=refresh_token"))
        return Response.json(renewed);
      if (String(input).endsWith("/user")) return Response.json(user);
      throw new Error("Request Auth tidak terduga");
    });
    vi.stubGlobal("fetch", fetchMock);

    const response = await middleware(requestWithExpiredSession());
    const forwarded = response.headers.get("x-middleware-request-cookie");
    const cookie = response.cookies.get(cookieName);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("grant_type=refresh_token"),
      expect.objectContaining({ method: "POST" }),
    );
    expect(cookie?.value).toMatch(/^base64-/);
    expect(forwarded).toContain(`${cookieName}=${cookie?.value}`);
    expect(forwarded).not.toContain(`${cookieName}.0`);
    expect(forwarded).toContain("ui=compact");
    expect(response.cookies.get(`${cookieName}.0`)?.maxAge).toBe(0);
    expect(response.headers.get("cache-control")).toContain("private");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("pragma")).toBe("no-cache");
  });

  it("menghapus sesi yang refresh token-nya sudah ditolak", async () => {
    const fetchMock = vi.fn(() =>
      Response.json(
        { code: "refresh_token_not_found", msg: "Invalid refresh token" },
        { status: 400, headers: { "x-supabase-api-version": "2024-01-01" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const response = await middleware(requestWithExpiredSession());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.cookies.get(`${cookieName}.0`)?.maxAge).toBe(0);
    expect(response.cookies.get(`${cookieName}.1`)?.maxAge).toBe(0);
    expect(response.headers.get("x-middleware-request-cookie")).toBe(
      "ui=compact",
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("mencakup halaman, serta melewatkan API, callback, dan aset", () => {
    for (const url of ["/", "/masuk", "/hotspot", "/tentang", "/favorit"]) {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
    }
    for (const url of [
      "/api/v1/grid",
      "/api/v1/places/nearby",
      "/auth/callback",
      "/_next/static/file.js",
      "/favicon.ico",
    ]) {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
    }
  });
});
