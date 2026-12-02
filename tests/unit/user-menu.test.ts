import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signOut } from "@/app/auth/sign-out";
import { getAccountName, getVerifiedAccount } from "@/lib/auth/account";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: vi.fn() }));
vi.mock("@/lib/supabase/public", () => ({ getSupabasePublicClient: vi.fn() }));

const session = { name: "sb-kuliner-test-auth-token.0", value: "dummy" };
const getAll = vi.fn();
const getClaims = vi.fn();
const endSession = vi.fn();
const maybeSingle = vi.fn();
const eq = vi.fn(() => ({ maybeSingle }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://kuliner-test.supabase.co");
  vi.mocked(cookies).mockResolvedValue({ getAll } as unknown as Awaited<
    ReturnType<typeof cookies>
  >);
  vi.mocked(redirect).mockImplementation(() => {
    throw new Error("NEXT_REDIRECT");
  });
  vi.mocked(getSupabaseServerClient).mockResolvedValue({
    auth: { getClaims, signOut: endSession },
    from,
  } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);
  getAll.mockReset().mockReturnValue([session]);
});

afterEach(() => vi.unstubAllEnvs());

describe("nama menu akun", () => {
  it("memverifikasi Bearer eksplisit tanpa membaca cookie", async () => {
    vi.mocked(getSupabasePublicClient).mockReturnValue({
      auth: { getClaims },
    } as unknown as ReturnType<typeof getSupabasePublicClient>);
    getClaims.mockResolvedValue({
      data: { claims: { sub: "akun-uji" } },
      error: null,
    });
    expect(await getVerifiedAccount("Bearer token-uji")).toMatchObject({
      id: "akun-uji",
    });
    expect(getSupabasePublicClient).toHaveBeenCalledWith("token-uji");
    expect(getClaims).toHaveBeenCalledWith("token-uji");
    expect(cookies).not.toHaveBeenCalled();
  });
  it("menampilkan tamu tanpa permintaan ke Supabase", async () => {
    getAll.mockReturnValue([]);
    expect(await getAccountName()).toBeNull();
    expect(getSupabaseServerClient).not.toHaveBeenCalled();
  });

  it("membaca nama profil setelah identitas terverifikasi", async () => {
    getClaims.mockResolvedValue({
      data: { claims: { sub: "akun-uji", email: "pengguna@example.test" } },
      error: null,
    });
    maybeSingle.mockResolvedValue({
      data: { display_name: "Nama yang disimpan" },
    });
    expect(await getAccountName()).toBe("Nama yang disimpan");
    expect(eq).toHaveBeenCalledWith("id", "akun-uji");
  });

  it("melewatkan profil bila sesi tidak valid", async () => {
    getClaims.mockResolvedValue({
      data: null,
      error: { message: "Sesi tidak valid" },
    });
    expect(await getAccountName()).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });
});

describe("keluar", () => {
  it("mengakhiri sesi di browser saat ini dan kembali ke peta", async () => {
    endSession.mockResolvedValue({ error: null });
    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT");
    expect(endSession).toHaveBeenCalledWith({ scope: "local" });
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("kembali ke peta jika cookie hilang walau Auth tidak terjangkau", async () => {
    getAll.mockReturnValueOnce([session]).mockReturnValue([]);
    endSession.mockResolvedValue({ error: { message: "Offline" } });
    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT");
  });

  it("menampilkan pesan coba lagi bila cookie masih ada setelah gagal", async () => {
    endSession.mockResolvedValue({ error: { message: "Gagal" } });
    expect(await signOut()).toBe("Belum bisa keluar. Coba lagi.");
    expect(redirect).not.toHaveBeenCalled();
  });
});
