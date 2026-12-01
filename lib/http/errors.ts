// Mapping error Zod → ApiError (VALIDATION_ERROR) — API.md §1.2, §4.
import { ZodError } from "zod";
import type { ApiError } from "./fail";

export function toValidationError(e: unknown): ApiError {
  if (e instanceof ZodError) {
    return {
      code: "VALIDATION_ERROR",
      message: "Input tidak valid. Periksa parameter.",
      details: e.issues.map((i) => ({
        field: i.path.join("."),
        issue: i.code,
      })),
    };
  }
  return { code: "VALIDATION_ERROR", message: "Input tidak valid." };
}
