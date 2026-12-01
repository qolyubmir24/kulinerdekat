// request_id — API.md §1.1. Ambil dari header x-request-id atau generate.
import { randomUUID } from "node:crypto";

export function getRequestId(req: Request): string {
  const header = req.headers.get("x-request-id");
  if (header && header.length <= 64 && /^[\w.-]+$/.test(header)) {
    return header;
  }
  return `req_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
}
