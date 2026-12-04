import { getVerifiedAccount } from "@/lib/auth/account";
import { fail } from "@/lib/http/fail";
import { getRequestId } from "@/lib/http/requestId";

export const privateHeaders = { "Cache-Control": "private, no-store" };

export async function authenticatedResponse(
  request: Request,
  resource: string,
  operation: (
    account: NonNullable<Awaited<ReturnType<typeof getVerifiedAccount>>>,
    meta: { request_id: string },
  ) => Promise<Response>,
  quota?: "favorites" | "reviews",
) {
  const meta = { request_id: getRequestId(request) };
  try {
    const account = await getVerifiedAccount(
      request.headers.get("authorization"),
    );
    if (!account)
      return fail(
        { code: "UNAUTHORIZED", message: `Masuk untuk mengakses ${resource}.` },
        meta,
        privateHeaders,
      );
    if (quota) {
      const { data: retryAfter, error } = await account.supabase.rpc(
        "claim_user_write_slot",
        { p_scope: quota },
      );
      if (error || retryAfter === null)
        throw error ?? new Error("Kuota tidak tersedia.");
      if (retryAfter > 0) {
        return fail(
          {
            code: "RATE_LIMITED",
            message: "Terlalu banyak perubahan. Coba lagi sebentar.",
          },
          meta,
          { ...privateHeaders, "Retry-After": String(retryAfter) },
        );
      }
    }
    return await operation(account, meta);
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "42501"
    ) {
      return fail(
        { code: "FORBIDDEN", message: `Akses ${resource} ditolak.` },
        meta,
        privateHeaders,
      );
    }
    return fail(
      {
        code: "INTERNAL_ERROR",
        message: `Permintaan ${resource} belum dapat diproses.`,
      },
      meta,
      privateHeaders,
    );
  }
}
