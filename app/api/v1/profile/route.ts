import { getVerifiedAccount } from "@/lib/auth/account";
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { readProfile, updateProfileName } from "@/lib/profile/profile";
import {
  profilePatchSchema,
  profileQuerySchema,
} from "@/lib/validation/profile";

const headers = { "Cache-Control": "private, no-store" };

async function respond(
  request: Request,
  operation: (
    account: NonNullable<Awaited<ReturnType<typeof getVerifiedAccount>>>,
  ) => Promise<unknown>,
) {
  const meta = { request_id: getRequestId(request) };
  try {
    const account = await getVerifiedAccount(
      request.headers.get("authorization"),
    );
    if (!account)
      return fail(
        { code: "UNAUTHORIZED", message: "Masuk untuk mengakses profil." },
        meta,
        headers,
      );

    const profile = await operation(account);
    if (!profile)
      return fail(
        { code: "NOT_FOUND", message: "Profil tidak ditemukan." },
        meta,
        headers,
      );
    return ok(profile, meta, { headers });
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "42501"
    ) {
      return fail(
        { code: "FORBIDDEN", message: "Akses profil ditolak." },
        meta,
        headers,
      );
    }
    return fail(
      { code: "INTERNAL_ERROR", message: "Profil belum dapat diproses." },
      meta,
      headers,
    );
  }
}

export async function GET(request: Request) {
  const query = profileQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success)
    return fail(
      toValidationError(query.error),
      { request_id: getRequestId(request) },
      headers,
    );

  return respond(request, ({ supabase, id }) => readProfile(supabase, id));
}

export async function PATCH(request: Request) {
  const parsed = profilePatchSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return fail(
      toValidationError(parsed.error),
      { request_id: getRequestId(request) },
      headers,
    );

  return respond(request, ({ supabase, id }) =>
    updateProfileName(supabase, id, parsed.data.display_name),
  );
}
