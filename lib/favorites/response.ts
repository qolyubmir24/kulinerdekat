import { getVerifiedAccount } from "@/lib/auth/account";
import { fail } from "@/lib/http/fail";
import { getRequestId } from "@/lib/http/requestId";

export const favoriteHeaders = { "Cache-Control": "private, no-store" };

export async function respondToFavorite(
  request: Request,
  operation: (
    account: NonNullable<Awaited<ReturnType<typeof getVerifiedAccount>>>,
    meta: { request_id: string },
  ) => Promise<Response>,
) {
  const meta = { request_id: getRequestId(request) };
  try {
    const account = await getVerifiedAccount(
      request.headers.get("authorization"),
    );
    if (!account)
      return fail(
        { code: "UNAUTHORIZED", message: "Masuk untuk mengakses favorit." },
        meta,
        favoriteHeaders,
      );
    return await operation(account, meta);
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "42501"
    ) {
      return fail(
        { code: "FORBIDDEN", message: "Akses favorit ditolak." },
        meta,
        favoriteHeaders,
      );
    }
    return fail(
      { code: "INTERNAL_ERROR", message: "Favorit belum dapat diproses." },
      meta,
      favoriteHeaders,
    );
  }
}
