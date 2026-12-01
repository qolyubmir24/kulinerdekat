// Envelope respons API — API.md §1.1. Semua route handler /api/v1/*
// mengembalikan { data, meta } atau { error, meta }.
import { NextResponse } from "next/server";

export interface ApiMeta {
  request_id: string;
  took_ms?: number;
  [key: string]: unknown;
}

export function ok(data: unknown, meta: ApiMeta, init?: ResponseInit) {
  return NextResponse.json({ data, meta }, init);
}
