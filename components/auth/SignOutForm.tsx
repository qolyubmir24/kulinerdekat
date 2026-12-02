"use client";

import { useActionState } from "react";

import { signOut } from "@/app/auth/sign-out";

export function SignOutForm() {
  const [error, action, pending] = useActionState(signOut, "");
  return (
    <form action={action} className="mt-2 border-t border-border pt-1">
      {error && (
        <p role="alert" className="px-2 py-1 text-xs text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full rounded-md px-2 text-left text-sm font-semibold text-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-60"
      >
        {pending ? "Sedang keluar…" : "Keluar"}
      </button>
    </form>
  );
}
