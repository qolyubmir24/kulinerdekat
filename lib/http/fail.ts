// Respons error API — API.md §1.1 & §1.2.
import { NextResponse } from "next/server";
import type { ApiMeta } from "./ok";

export interface ApiError {
  code:
    | "VALIDATION_ERROR"
    | "UNAUTHORIZED"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "CONFLICT"
    | "UNPROCESSABLE"
    | "RATE_LIMITED"
    | "INTERNAL_ERROR"
    | "DATA_UNAVAILABLE";
  message: string;
  details?: Array<{ field: string; issue: string }>;
}

/** Status per kode, tabel API.md §1.2. */
const STATUS_BY_CODE: Record<ApiError["code"], number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  DATA_UNAVAILABLE: 503,
};

export function fail(error: ApiError, meta: ApiMeta, headers?: Record<string, string>) {
  const status = STATUS_BY_CODE[error.code];
  return NextResponse.json(
    { error, meta },
    { status, headers }
  );
}
