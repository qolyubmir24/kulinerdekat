"use client";

import { Star } from "lucide-react";
import { useId } from "react";

import { REVIEW_RATINGS } from "@/lib/validation/reviews";

export function StarRating({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const group = useId();
  return (
    <fieldset>
      <legend className="text-sm font-semibold">Rating</legend>
      <div className="mt-1 flex w-fit">
        {REVIEW_RATINGS.map((rating) => (
          <label
            key={rating}
            className="relative grid size-11 place-items-center rounded-md hover:bg-primary-50 focus-within:outline-2 focus-within:outline-primary-500"
          >
            <input
              type="radio"
              name={group}
              aria-label={`Beri ${rating} dari 5 bintang`}
              checked={value === rating}
              onChange={() => onChange(rating)}
              className="peer sr-only"
            />
            <Star
              aria-hidden="true"
              size={23}
              className={
                rating <= value
                  ? "fill-primary-500 text-primary-700"
                  : "text-muted"
              }
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
