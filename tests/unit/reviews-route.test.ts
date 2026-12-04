import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET, POST } from "@/app/api/v1/places/[id]/reviews/route";
import { DELETE } from "@/app/api/v1/reviews/[id]/route";
import { getVerifiedAccount } from "@/lib/auth/account";
import {
  deleteReview,
  listReviews,
  placeRating,
  saveReview,
} from "@/lib/reviews/reviews";
import { getSupabasePublicClient } from "@/lib/supabase/public";

vi.mock("@/lib/auth/account", () => ({ getVerifiedAccount: vi.fn() }));
vi.mock("@/lib/reviews/reviews", () => ({
  deleteReview: vi.fn(),
  listReviews: vi.fn(),
  placeRating: vi.fn(),
  saveReview: vi.fn(),
}));
vi.mock("@/lib/supabase/public", () => ({ getSupabasePublicClient: vi.fn() }));

const userId = "8cfbdf2a-5a40-44db-b8f8-c636f0c56b2e";
const placeId = "7d432c44-d9d8-4c6c-bc39-16242df998df";
const reviewId = "137d865a-3fa2-41f9-99f2-189707e72893";
const rpc = vi.fn();
const authClient = { rpc } as unknown as ReturnType<
  typeof getSupabasePublicClient
>;
const anonymous = { kind: "anon" } as unknown as ReturnType<
  typeof getSupabasePublicClient
>;
const origin = "http://localhost/api/v1";
const reviewsUrl = `${origin}/places/${placeId}/reviews`;
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const request = (body: unknown) =>
  new Request(reviewsUrl, { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
  vi.resetAllMocks();
  rpc.mockResolvedValue({ data: 0, error: null });
  vi.mocked(getVerifiedAccount).mockResolvedValue({
    id: userId,
    supabase: authClient,
    email: undefined,
  });
  vi.mocked(getSupabasePublicClient).mockReturnValue(anonymous);
});

describe("API ulasan", () => {
  it("GET dapat dibaca tamu, mengembalikan kunci ringkasan dan request ID", async () => {
    vi.mocked(getVerifiedAccount).mockResolvedValue(null);
    vi.mocked(listReviews).mockResolvedValue({
      data: [],
      total: 1,
      summary: { avg: 5, 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
    });
    const response = await GET(
      new Request(`${reviewsUrl}?sort=rating_desc`, {
        headers: { "x-request-id": "ulasan-uji" },
      }),
      params(placeId),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({
      meta: { request_id: "ulasan-uji", summary: { "5": 1 } },
    });
    expect(listReviews).toHaveBeenCalledWith(anonymous, placeId, undefined, {
      limit: 10,
      offset: 0,
      sort: "rating_desc",
    });
  });

  it.each([
    { rating: 0 },
    { rating: 6 },
    { rating: 4, body: "x".repeat(501) },
    { rating: 4, user_id: userId },
  ])("POST menolak input tidak valid", async (body) => {
    expect((await POST(request(body), params(placeId))).status).toBe(400);
    expect(saveReview).not.toHaveBeenCalled();
  });

  it("POST mengharuskan sesi", async () => {
    vi.mocked(getVerifiedAccount).mockResolvedValue(null);
    expect((await POST(request({ rating: 5 }), params(placeId))).status).toBe(
      401,
    );
    expect(saveReview).not.toHaveBeenCalled();
  });

  it.each([201, 200] as const)(
    "POST menyimpan sebagai akun terverifikasi dengan status %i",
    async (status) => {
      vi.mocked(placeRating).mockResolvedValue({ avg: 5, count: 1 });
      vi.mocked(saveReview).mockResolvedValue({
        status,
        data: {
          id: reviewId,
          rating: 5,
          body: "",
          created_at: "2026-12-03T00:00:00Z",
          updated_at: "2026-12-03T00:00:00Z",
        },
      });
      const response = await POST(request({ rating: 5 }), params(placeId));
      expect(response.status).toBe(status);
      expect(await response.json()).toMatchObject({
        data: { id: reviewId },
        meta: { place_rating: { avg: 5, count: 1 } },
      });
      expect(saveReview).toHaveBeenCalledWith(authClient, userId, placeId, {
        rating: 5,
        body: "",
      });
    },
  );

  it.each([
    [true, 204],
    [false, 404],
  ] as const)("DELETE terbatas pada pemilik (%s)", async (removed, status) => {
    vi.mocked(deleteReview).mockResolvedValue(removed);
    const response = await DELETE(
      new Request(`${origin}/reviews/${reviewId}`, { method: "DELETE" }),
      params(reviewId),
    );
    expect(response.status).toBe(status);
    expect(deleteReview).toHaveBeenCalledWith(authClient, userId, reviewId);
    if (removed) expect(await response.text()).toBe("");
  });
});
