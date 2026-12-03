import { NextResponse, type NextRequest } from "next/server";

import { authPageHref, safeNext } from "@/lib/auth/redirect";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { authCallbackSchema } from "@/lib/validation/auth";

export async function GET(request: NextRequest) {
  const params = new URLSearchParams(request.nextUrl.searchParams);
  const targets = params.getAll("next");
  const next = safeNext(targets.length === 1 ? targets[0] : null);
  params.delete("next");
  const parsed = authCallbackSchema.safeParse(Object.fromEntries(params));
  let destination = `${authPageHref("/masuk", next)}${next === "/" ? "?" : "&"}status=tautan-tidak-valid`;

  if (parsed.success && params.size === Object.keys(parsed.data).length) {
    try {
      const { auth } = await getSupabaseServerClient();
      const result =
        "code" in parsed.data
          ? await auth.exchangeCodeForSession(parsed.data.code)
          : await auth.verifyOtp(parsed.data);
      if (!result.error && result.data.session) destination = next;
    } catch {
      // Respons kegagalan tidak menampilkan token atau pesan dari penyedia Auth.
    }
  }

  return new NextResponse(null, {
    status: 303,
    headers: {
      Location: destination,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
