"use server";

import { redirect } from "next/navigation";

import { authCallbackUrl, safeNext } from "@/lib/auth/redirect";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  authEmailSchema,
  authModeSchema,
  authPasswordSchema,
  type AuthMode,
} from "@/lib/validation/auth";

type AuthState = {
  status: "idle" | "success" | "error";
  message?: string;
  field?: "email" | "password";
  destination?: string;
};

export async function authenticate(
  mode: AuthMode,
  _previous: AuthState,
  form: FormData,
): Promise<AuthState> {
  if (!authModeSchema.safeParse(mode).success)
    return { status: "error", message: "Permintaan akun tidak valid." };
  const email = authEmailSchema.safeParse(form.get("email"));
  if (!email.success)
    return {
      status: "error",
      message: "Masukkan alamat email yang valid.",
      field: "email",
    };

  const password = authPasswordSchema.safeParse(form.get("password"));
  if (mode !== "magic" && !password.success)
    return {
      status: "error",
      message: "Kata sandi harus terdiri dari 8 sampai 256 karakter.",
      field: "password",
    };

  const targets = form.getAll("next");
  const next = safeNext(
    targets.length === 1 && typeof targets[0] === "string" ? targets[0] : null,
  );
  let signedIn = false;
  try {
    const { auth } = await getSupabaseServerClient();
    if (mode === "magic") {
      await auth.signInWithOtp({
        email: email.data,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: authCallbackUrl(next),
        },
      });
    } else if (password.success && mode === "signup") {
      const { data, error } = await auth.signUp({
        email: email.data,
        password: password.data,
        options: {
          emailRedirectTo: authCallbackUrl(next),
          data: {
            display_name: Array.from(email.data.split("@")[0])
              .slice(0, 60)
              .join(""),
          },
        },
      });
      signedIn = !error && Boolean(data.session);
    } else if (password.success) {
      const { data, error } = await auth.signInWithPassword({
        email: email.data,
        password: password.data,
      });
      if (error || !data.session)
        return {
          status: "error",
          message:
            "Belum bisa masuk. Periksa email dan kata sandi, atau cek tautan konfirmasi di kotak masuk.",
        };
      signedIn = true;
    }
  } catch {
    return {
      status: "error",
      message: "Layanan akun belum dapat dihubungi. Coba lagi nanti.",
    };
  }

  if (signedIn) {
    // Server Action redirects can omit the fragment during client navigation.
    if (next.includes("#")) return { status: "success", destination: next };
    redirect(next);
  }
  return {
    status: "success",
    message:
      mode === "signup"
        ? "Jika alamat ini bisa digunakan untuk mendaftar, tautan konfirmasi akan dikirim. Periksa kotak masuk dan folder spam."
        : "Jika alamat ini bisa digunakan untuk masuk, tautan masuk akan dikirim. Periksa kotak masuk dan folder spam.",
  };
}
