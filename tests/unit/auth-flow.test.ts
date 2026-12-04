import { NextRequest } from "next/server";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authenticate } from "@/app/auth/actions";
import { GET } from "@/app/auth/callback/route";
import { authPageHref, safeNext } from "@/lib/auth/redirect";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("NEXT_REDIRECT");
  }),
}));

const auth = {
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signInWithOtp: vi.fn(),
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
};

function form(next = "/hotspot", password = "contoh-password") {
  const data = new FormData();
  data.set("email", "uji@example.test");
  data.set("password", password);
  data.set("next", next);
  return data;
}

const idle = { status: "idle" } as const;
const reviewTarget =
  "/place/123?lat=-7.8&lng=110.37&review_page=2#reviews-heading";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://kuliner.example");
  vi.mocked(redirect).mockImplementation(() => {
    throw new Error("NEXT_REDIRECT");
  });
  vi.mocked(getSupabaseServerClient).mockResolvedValue({
    auth,
  } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);
});

afterEach(() => vi.unstubAllEnvs());

describe("form dan URL akun", () => {
  it.each([
    "https://example.test",
    "//example.test",
    "/\\example.test",
    "/%2fexample.test",
    "/a/..//example.test",
    "/a%ZZ",
    "/masuk?mode=magic",
    "/daftar/",
    "/auth/callback",
  ])(
    "menolak tujuan eksternal, tujuan rusak, atau halaman autentikasi %s",
    (next) => {
      expect(safeNext(next)).toBe("/");
    },
  );

  it("menjaga tujuan lokal setelah masuk", async () => {
    auth.signInWithPassword.mockResolvedValue({
      data: { session: {} },
      error: null,
    });
    await expect(
      authenticate("login", idle, form("/favorit?offset=20")),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/favorit?offset=20");
  });

  it("mengembalikan URL dengan fragmen ke browser setelah masuk", async () => {
    auth.signInWithPassword.mockResolvedValue({
      data: { session: {} },
      error: null,
    });
    expect(await authenticate("login", idle, form(reviewTarget))).toEqual({
      status: "success",
      destination: reviewTarget,
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it("mempertahankan halaman dan fragmen saat berpindah mode masuk", () => {
    const link = new URL(
      authPageHref("/masuk", reviewTarget, "magic"),
      "https://kuliner.example",
    );
    expect(link.searchParams.get("next")).toBe(reviewTarget);
    expect(link.searchParams.get("mode")).toBe("magic");
  });

  it("memvalidasi input sebelum memanggil Supabase", async () => {
    expect(
      await authenticate("signup", idle, form("/", "pendek")),
    ).toMatchObject({ status: "error", field: "password" });
    expect(getSupabaseServerClient).not.toHaveBeenCalled();
  });

  it("langsung membuka tujuan setelah daftar jika Supabase membuat sesi", async () => {
    auth.signUp.mockResolvedValueOnce({
      data: { session: {} },
      error: null,
    });
    await expect(
      authenticate("signup", idle, form("/hotspot")),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/hotspot");
  });

  it("mempertahankan pesan yang sama saat signup baru atau email sudah terdaftar", async () => {
    auth.signUp
      .mockResolvedValueOnce({ data: { session: null }, error: null })
      .mockResolvedValueOnce({
        data: { session: null },
        error: { code: "user_already_exists" },
      });
    const ok = await authenticate("signup", idle, form());
    expect(ok.status).toBe("success");
    expect(ok.message).toContain("pilih Masuk");
    expect(ok.message).not.toContain("tautan konfirmasi");
    expect(await authenticate("signup", idle, form())).toEqual(ok);
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: {
          emailRedirectTo:
            "https://kuliner.example/auth/callback?next=%2Fhotspot",
          data: { display_name: "uji" },
        },
      }),
    );
  });

  it("mengirim tautan masuk tanpa membuat akun baru", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: { code: "otp_disabled" } });
    expect(
      await authenticate("magic", idle, form("//example.test", "")),
    ).toMatchObject({ status: "success" });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "uji@example.test",
      options: {
        shouldCreateUser: false,
        emailRedirectTo: "https://kuliner.example/auth/callback?next=%2F",
      },
    });
  });
});

describe("callback email", () => {
  it.each([
    ["code=kode", "exchangeCodeForSession"],
    ["token_hash=hash&type=magiclink", "verifyOtp"],
  ] as const)("membentuk sesi untuk %s", async (query, method) => {
    auth[method].mockResolvedValue({ data: { session: {} }, error: null });
    const response = await GET(
      new NextRequest(
        `https://kuliner.example/auth/callback?${query}&next=${encodeURIComponent(reviewTarget)}`,
      ),
    );
    expect(auth[method]).toHaveBeenCalledOnce();
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(reviewTarget);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("memakai peta sebagai tujuan jika callback membawa next ganda", async () => {
    auth.verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });
    const response = await GET(
      new NextRequest(
        "https://kuliner.example/auth/callback?token_hash=hash&type=magiclink&next=%2Fprofil&next=%2Ffavorit",
      ),
    );
    expect(response.headers.get("location")).toBe("/");
  });

  it("menolak token pemulihan dalam callback login dan membuang tujuan eksternal", async () => {
    const response = await GET(
      new NextRequest(
        "https://kuliner.example/auth/callback?token_hash=hash&type=recovery&next=%2F%2Fexample.test",
      ),
    );
    expect(getSupabaseServerClient).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "/masuk?status=tautan-tidak-valid",
    );
  });
});
