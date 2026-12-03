"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { StarRating } from "@/components/reviews/StarRating";
import { authPageHref } from "@/lib/auth/redirect";
import { REVIEW_BODY_LIMIT, reviewBodySchema } from "@/lib/validation/reviews";

const savedReviewSchema = z.object({
  data: z.object({
    id: z.uuid(),
    rating: z.number().int().min(1).max(5),
    body: z.string(),
  }),
});
type OwnReview = z.infer<typeof savedReviewSchema>["data"];

export function ReviewForm({
  placeId,
  initial,
}: {
  placeId: string;
  initial: OwnReview | null;
}) {
  const router = useRouter();
  const [reviewId, setReviewId] = useState(initial?.id ?? null);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [body, setBody] = useState(initial?.body ?? "");
  const [feedback, setFeedback] = useState("");
  const count = Array.from(body).length;

  const mutation = useMutation({
    networkMode: "always",
    mutationFn: async (
      request:
        | { kind: "save"; rating: number; body: string }
        | { kind: "delete"; id: string },
    ) => {
      if (!navigator.onLine)
        throw new Error("Kamu sedang offline. Coba lagi setelah terhubung.");
      const saving = request.kind === "save";
      const response = await fetch(
        saving
          ? `/api/v1/places/${placeId}/reviews`
          : `/api/v1/reviews/${request.id}`,
        saving
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                rating: request.rating,
                body: request.body,
              }),
            }
          : { method: "DELETE" },
      );
      if (response.status === 401) {
        router.push(
          authPageHref("/masuk", `/place/${placeId}#reviews-heading`),
        );
        throw new Error("Sesi berakhir. Masuk kembali untuk melanjutkan.");
      }
      if (!response.ok && (saving || response.status !== 404))
        throw new Error("Perubahan ulasan belum tersimpan. Coba lagi.");
      if (!saving) return null;

      const result = savedReviewSchema.safeParse(
        await response.json().catch(() => null),
      );
      if (!result.success)
        throw new Error("Ulasan belum dapat dikonfirmasi. Muat ulang halaman.");
      return { review: result.data.data, created: response.status === 201 };
    },
    onSuccess(result) {
      const review = result?.review;
      setReviewId(review?.id ?? null);
      setRating(review?.rating ?? 0);
      setBody(review?.body ?? "");
      setFeedback(review ? "Ulasan tersimpan." : "Ulasan dihapus.");
      if (result?.created) {
        const params = new URLSearchParams(window.location.search);
        if (params.has("review_page")) {
          params.delete("review_page");
          const query = params.size ? `?${params}` : "";
          router.replace(`/place/${placeId}${query}#review-list-heading`);
          return;
        }
      }
      router.refresh();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending) return;
    const parsed = reviewBodySchema.safeParse({ rating, body });
    if (!parsed.success) return;
    setFeedback("");
    mutation.mutate({ kind: "save", ...parsed.data });
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 rounded-lg border border-border bg-bg p-4"
    >
      <fieldset disabled={mutation.isPending} className="space-y-3">
        <StarRating value={rating} onChange={setRating} />
        <div>
          <label htmlFor="review-body" className="text-sm font-semibold">
            Tulis ulasan{" "}
            <span className="font-normal text-muted">(opsional)</span>
          </label>
          <textarea
            id="review-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            aria-describedby="review-counter"
            aria-invalid={count > REVIEW_BODY_LIMIT}
            className="mt-1 block min-h-24 w-full rounded-md border border-border px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary-500 aria-invalid:border-danger"
          />
          <p
            id="review-counter"
            className={`mt-1 text-right text-xs ${count > REVIEW_BODY_LIMIT ? "text-danger" : "text-muted"}`}
          >
            {count}/{REVIEW_BODY_LIMIT}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!rating || count > REVIEW_BODY_LIMIT}
            className="min-h-11 rounded-md bg-primary-500 px-3 text-sm font-semibold text-text hover:bg-primary-600 focus-visible:outline-2 focus-visible:outline-primary-700 disabled:opacity-60"
          >
            {mutation.isPending && mutation.variables.kind === "save"
              ? "Menyimpan…"
              : reviewId
                ? "Perbarui ulasan"
                : "Kirim ulasan"}
          </button>
          {reviewId && (
            <button
              type="button"
              onClick={() => {
                setFeedback("");
                mutation.mutate({ kind: "delete", id: reviewId });
              }}
              className="min-h-11 rounded-md border border-border px-3 text-sm font-semibold text-danger hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-60"
            >
              {mutation.isPending && mutation.variables.kind === "delete"
                ? "Menghapus…"
                : "Hapus ulasan"}
            </button>
          )}
        </div>
      </fieldset>
      {mutation.isError && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {mutation.error.message}
        </p>
      )}
      {feedback && (
        <p role="status" className="mt-2 text-sm font-semibold">
          {feedback}
        </p>
      )}
    </form>
  );
}
