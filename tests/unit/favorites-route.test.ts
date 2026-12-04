import { beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE } from "@/app/api/v1/favorites/[placeId]/route";
import { GET, POST } from "@/app/api/v1/favorites/route";
import { getVerifiedAccount } from "@/lib/auth/account";
import {
  addFavorite,
  listFavorites,
  removeFavorite,
} from "@/lib/favorites/favorites";

vi.mock("@/lib/auth/account", () => ({ getVerifiedAccount: vi.fn() }));
vi.mock("@/lib/favorites/favorites", () => ({
  addFavorite: vi.fn(),
  listFavorites: vi.fn(),
  removeFavorite: vi.fn(),
}));

const id = "8cfbdf2a-5a40-44db-b8f8-c636f0c56b2e";
const placeId = "7d432c44-d9d8-4c6c-bc39-16242df998df";
const rpc = vi.fn();
const supabase = { rpc } as unknown as NonNullable<
  Awaited<ReturnType<typeof getVerifiedAccount>>
>["supabase"];
const base = "http://localhost/api/v1/favorites";

beforeEach(() => {
  vi.resetAllMocks();
  rpc.mockResolvedValue({ data: 0, error: null });
  vi.mocked(getVerifiedAccount).mockResolvedValue({
    id,
    supabase,
    email: undefined,
  });
});

function post(body: unknown) {
  return POST(
    new Request(base, { method: "POST", body: JSON.stringify(body) }),
  );
}

describe("API favorit", () => {
  it("mengembalikan Retry-After ketika kuota akun habis", async () => {
    rpc.mockResolvedValue({ data: 12, error: null });
    const response = await post({ place_id: placeId });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("12");
    expect(addFavorite).not.toHaveBeenCalled();
  });

  it("membatasi daftar ke akun terverifikasi dan mendukung filter tempat", async () => {
    vi.mocked(listFavorites).mockResolvedValue({ data: [], total: 21 });
    const response = await GET(
      new Request(`${base}?place_ids=${placeId}`, {
        headers: { "x-request-id": "favorit-uji" },
      }),
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      data: [],
      meta: {
        request_id: "favorit-uji",
        total: 21,
        limit: 20,
        offset: 0,
        has_more: true,
      },
    });
    expect(listFavorites).toHaveBeenCalledWith(supabase, id, {
      place_ids: [placeId],
      limit: 20,
      offset: 0,
    });
  });

  it("mengembalikan 401 untuk tamu tanpa menulis favorit", async () => {
    vi.mocked(getVerifiedAccount).mockResolvedValue(null);
    expect((await post({ place_id: placeId })).status).toBe(401);
    expect(addFavorite).not.toHaveBeenCalled();
  });

  it("menolak ID akun pada body", async () => {
    expect((await post({ place_id: placeId, user_id: id })).status).toBe(400);
    expect(addFavorite).not.toHaveBeenCalled();
  });

  it.each([
    ["created", 201],
    ["existing", 200],
  ] as const)("POST %s menghasilkan %i", async (status, code) => {
    vi.mocked(addFavorite).mockResolvedValue({
      status,
      data: { place_id: placeId, created_at: "2026-12-03T00:00:00Z" },
    });
    const response = await post({ place_id: placeId });
    expect(response.status).toBe(code);
    expect(addFavorite).toHaveBeenCalledWith(supabase, id, placeId);
    expect((await response.json()).data.place_id).toBe(placeId);
  });

  it.each([
    [true, 204],
    [false, 404],
  ] as const)(
    "DELETE id milik sendiri (%s) menghasilkan %i",
    async (found, status) => {
      vi.mocked(removeFavorite).mockResolvedValue(found);
      const response = await DELETE(
        new Request(`${base}/${placeId}`, {
          method: "DELETE",
          headers: { "x-request-id": "favorit-uji" },
        }),
        { params: Promise.resolve({ placeId }) },
      );
      expect(response.status).toBe(status);
      expect(removeFavorite).toHaveBeenCalledWith(supabase, id, placeId);
      if (found) {
        expect(response.headers.get("x-request-id")).toBe("favorit-uji");
        expect(await response.text()).toBe("");
      }
    },
  );
});
