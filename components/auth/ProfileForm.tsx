"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { authPageHref } from "@/lib/auth/redirect";
import {
  DISPLAY_NAME_LIMIT,
  profilePatchSchema,
} from "@/lib/validation/profile";

const savedProfile = z.object({
  data: z.object({ display_name: profilePatchSchema.shape.display_name }),
});

export function ProfileForm({ displayName }: { displayName: string }) {
  const router = useRouter();
  const [name, setName] = useState(displayName);
  const [validationError, setValidationError] = useState("");
  const save = useMutation({
    networkMode: "always",
    mutationFn: async (display_name: string) => {
      if (!navigator.onLine)
        throw new Error(
          "Kamu sedang offline. Sambungkan internet dan coba lagi.",
        );
      const response = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name }),
      });
      if (response.status === 401) {
        router.push(authPageHref("/masuk", "/profil"));
        throw new Error(
          "Sesi berakhir. Masuk kembali untuk menyimpan perubahan.",
        );
      }
      if (!response.ok) throw new Error("Nama belum tersimpan. Coba lagi.");

      const payload = savedProfile.safeParse(
        await response.json().catch(() => null),
      );
      if (!payload.success)
        throw new Error("Nama belum dapat dikonfirmasi. Muat ulang halaman.");
      return payload.data.data.display_name;
    },
    onSuccess(saved) {
      setName(saved);
      router.refresh();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;
    const result = profilePatchSchema.safeParse({ display_name: name });
    if (!result.success) {
      setValidationError(
        `Isi nama tampilan dengan 1–${DISPLAY_NAME_LIMIT} karakter.`,
      );
      return;
    }
    save.mutate(result.data.display_name);
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-4">
      <div>
        <label htmlFor="display-name" className="text-sm font-semibold">
          Nama tampilan
        </label>
        <input
          id="display-name"
          required
          value={name}
          disabled={save.isPending}
          onChange={(event) => {
            setName(event.target.value);
            setValidationError("");
            if (!save.isIdle) save.reset();
          }}
          aria-invalid={Boolean(validationError)}
          aria-describedby={
            validationError ? "profile-feedback" : "profile-hint"
          }
          className="mt-1 block min-h-11 w-full rounded-md border border-border bg-bg px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary-500 aria-invalid:border-danger"
        />
        <p id="profile-hint" className="mt-1 text-xs text-muted">
          Maksimal {DISPLAY_NAME_LIMIT} karakter.
        </p>
      </div>
      {(validationError || save.isError) && (
        <p
          id="profile-feedback"
          role="alert"
          className="text-sm font-semibold text-danger"
        >
          {validationError || save.error?.message}
        </p>
      )}
      {save.isSuccess && (
        <p role="status" className="text-sm font-semibold text-text">
          Nama tampilan tersimpan.
        </p>
      )}
      <button
        type="submit"
        disabled={save.isPending}
        className="min-h-11 rounded-md bg-primary-500 px-4 text-sm font-bold text-inverse hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 disabled:opacity-60"
      >
        {save.isPending ? "Menyimpan…" : "Simpan perubahan"}
      </button>
    </form>
  );
}
