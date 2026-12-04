"use client";

import { useActionState, useState } from "react";

import { authenticate } from "@/app/auth/actions";
import { AuthDestination } from "@/components/auth/AuthDestination";
import type { AuthMode } from "@/lib/validation/auth";

const buttons = {
  login: "Masuk",
  signup: "Daftar",
  magic: "Kirim tautan masuk",
};
const inputClass =
  "mt-1 block min-h-11 w-full rounded-md border border-border bg-bg px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary-500 aria-invalid:border-danger";

export function AuthForm({ mode, next }: { mode: AuthMode; next: string }) {
  const [state, action, pending] = useActionState(
    authenticate.bind(null, mode),
    { status: "idle" },
  );
  const [email, setEmail] = useState("");
  const feedback = state.status !== "idle";

  if (state.destination) return <AuthDestination href={state.destination} />;

  return (
    <form action={action} className="mt-5 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="text-sm font-semibold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={state.field === "email"}
          aria-describedby={
            state.field === "email" ? "auth-feedback" : undefined
          }
          className={inputClass}
        />
      </div>
      {mode !== "magic" && (
        <div>
          <label htmlFor="password" className="text-sm font-semibold">
            Kata sandi
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={
              mode === "signup" ? "new-password" : "current-password"
            }
            required
            minLength={8}
            maxLength={256}
            aria-invalid={state.field === "password"}
            aria-describedby={
              state.field === "password"
                ? "auth-feedback"
                : mode === "signup"
                  ? "password-hint"
                  : undefined
            }
            className={inputClass}
          />
          {mode === "signup" && (
            <p id="password-hint" className="mt-1 text-xs text-muted">
              Minimal 8 karakter.
            </p>
          )}
        </div>
      )}
      {feedback && (
        <p
          id="auth-feedback"
          role={state.status === "error" ? "alert" : "status"}
          className={
            state.status === "error"
              ? "rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
              : "rounded-md border border-success/30 bg-success/5 px-3 py-2 text-sm text-text"
          }
        >
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full rounded-md bg-primary-500 px-4 text-sm font-bold text-inverse hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 disabled:opacity-60"
      >
        {pending ? "Memproses…" : buttons[mode]}
      </button>
    </form>
  );
}
