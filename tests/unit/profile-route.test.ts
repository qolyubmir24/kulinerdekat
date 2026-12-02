import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET, PATCH } from "@/app/api/v1/profile/route";
import { getVerifiedAccount } from "@/lib/auth/account";
import { readProfile, updateProfileName } from "@/lib/profile/profile";

vi.mock("@/lib/auth/account", () => ({ getVerifiedAccount: vi.fn() }));
vi.mock("@/lib/profile/profile", () => ({
  readProfile: vi.fn(),
  updateProfileName: vi.fn(),
}));

const id = "8cfbdf2a-5a40-44db-b8f8-c636f0c56b2e";
const supabase = {} as NonNullable<
  Awaited<ReturnType<typeof getVerifiedAccount>>
>["supabase"];

function request(body?: unknown, authorization?: string) {
  const headers = new Headers({ "x-request-id": "profil-test" });
  if (authorization) headers.set("authorization", authorization);
  return new Request("http://localhost/api/v1/profile", {
    headers,
    method: body === undefined ? "GET" : "PATCH",
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getVerifiedAccount).mockResolvedValue({
    id,
    email: undefined,
    supabase,
  });
});

describe("API profil", () => {
  it("mengembalikan 401 privat untuk tamu", async () => {
    vi.mocked(getVerifiedAccount).mockResolvedValue(null);
    const response = await GET(request());
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(readProfile).not.toHaveBeenCalled();
  });

  it("GET membaca profil dan jumlah milik akun terverifikasi", async () => {
    const profile = {
      id,
      display_name: "Rani",
      avatar_url: null,
      favorite_count: 2,
      review_count: 1,
      created_at: "2026-12-02T00:00:00.000Z",
    };
    vi.mocked(readProfile).mockResolvedValue(profile);
    const response = await GET(request(undefined, "Bearer fixture"));
    expect(response.status).toBe(200);
    expect(getVerifiedAccount).toHaveBeenCalledWith("Bearer fixture");
    expect(readProfile).toHaveBeenCalledWith(supabase, id);
    expect(await response.json()).toEqual({
      data: profile,
      meta: { request_id: "profil-test" },
    });
  });

  it("PATCH melakukan trim dan memakai ID sesi", async () => {
    vi.mocked(updateProfileName).mockResolvedValue({
      id,
      display_name: "Rani P",
    });
    const response = await PATCH(request({ display_name: "  Rani P  " }));
    expect(response.status).toBe(200);
    expect(updateProfileName).toHaveBeenCalledWith(supabase, id, "Rani P");
    expect(await response.json()).toMatchObject({
      data: { id, display_name: "Rani P" },
    });
  });

  it.each([
    { display_name: "  " },
    { display_name: "a".repeat(61) },
    { display_name: "Rani", id: "akun lain" },
    { display_name: "Rani\0" },
  ])("menolak payload di luar kontrak", async (body) => {
    expect((await PATCH(request(body))).status).toBe(400);
    expect(updateProfileName).not.toHaveBeenCalled();
  });

  it("mengembalikan 404 jika profil belum ada", async () => {
    vi.mocked(readProfile).mockResolvedValue(null);
    expect((await GET(request())).status).toBe(404);
  });
});
