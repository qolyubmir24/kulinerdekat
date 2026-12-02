#!/usr/bin/env node
/**
 * Normalisasi jam buka OSM (M1-05) — DATABASE.md §7.3.
 *
 *   pnpm data:hours            # hanya baris yang berubah / belum punya hours
 *   pnpm data:hours --force    # normalisasi ulang semua baris
 *   pnpm data:hours --dry-run
 */

import fs from "node:fs";

import { type NormalizedHours, normalizeHours } from "./lib/hours";

type PlaceRow = {
  id: string;
  hours_raw: string;
  hours: NormalizedHours | null;
};

type UpdateRow = { id: string; hours: NormalizedHours };

const PAGE_SIZE = 1000;
const BATCH_SIZE = 500;

function loadEnv(): void {
  for (const file of [".env.local", ".env"]) {
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const match = /^([A-Z0-9_]+)\s*=\s*(.*)$/.exec(trimmed);
      if (!match) continue;
      const value = match[2].trim().replace(/^["']|["']$/g, "");
      if (!(match[1] in process.env)) process.env[match[1]] = value;
    }
    return;
  }
}

function optionValue(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}

async function fetchRows(baseUrl: string, headers: HeadersInit): Promise<PlaceRow[]> {
  const rows: PlaceRow[] = [];
  let offset = 0;

  for (;;) {
    const response = await fetch(
      `${baseUrl}/rest/v1/places?select=id,hours_raw,hours` +
        `&hours_raw=not.is.null&order=id.asc&limit=${PAGE_SIZE}&offset=${offset}`,
      { headers },
    );
    if (!response.ok) {
      throw new Error(`Gagal membaca places (${response.status}): ${await response.text()}`);
    }
    const page = (await response.json()) as PlaceRow[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
    offset += PAGE_SIZE;
  }
}

async function updateHours(
  baseUrl: string,
  headers: HeadersInit,
  rows: UpdateRow[],
): Promise<number> {
  let updated = 0;
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    const chunk = rows.slice(start, start + BATCH_SIZE);
    const response = await fetch(`${baseUrl}/rest/v1/rpc/update_places_hours`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_rows: chunk }),
    });
    if (!response.ok) {
      throw new Error(`RPC gagal (${response.status}): ${await response.text()}`);
    }
    updated += Number(await response.json());
    console.log(`  update ${Math.min(start + BATCH_SIZE, rows.length)}/${rows.length}...`);
  }
  return updated;
}

async function main(): Promise<void> {
  loadEnv();

  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const apiKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !apiKey) {
    throw new Error("Env NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi.");
  }

  const headers = {
    apikey: apiKey,
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  const dryRun = process.argv.includes("--dry-run");
  const force = process.argv.includes("--force");
  const limit = Number(optionValue("limit") ?? 0);

  const allRows = await fetchRows(baseUrl, headers);
  let targets = allRows.filter(
    (row) => force || !row.hours || row.hours.raw !== row.hours_raw,
  );
  if (limit > 0) targets = targets.slice(0, limit);

  console.log(`Baris berjam buka : ${allRows.length.toLocaleString("id-ID")}`);
  console.log(`Perlu dinormalisasi: ${targets.length.toLocaleString("id-ID")}`);

  const updates: UpdateRow[] = [];
  const failed: string[] = [];
  const ruleCounts: Record<number, number> = {};

  for (const row of targets) {
    const normalized = normalizeHours(row.hours_raw);
    if (!normalized) {
      failed.push(row.hours_raw);
      continue;
    }
    updates.push({ id: row.id, hours: normalized });
    ruleCounts[normalized.rules.length] = (ruleCounts[normalized.rules.length] ?? 0) + 1;
  }

  console.log(`Berhasil          : ${updates.length.toLocaleString("id-ID")}`);
  console.log(`Gagal diparse     : ${failed.length.toLocaleString("id-ID")}`);
  for (const [rules, count] of Object.entries(ruleCounts)) {
    console.log(`  ${rules} rule       : ${count.toLocaleString("id-ID")}`);
  }
  for (const raw of failed.slice(0, 5)) {
    console.log(`  gagal: ${raw.slice(0, 70)}`);
  }

  if (dryRun) {
    console.log("Dry-run: tidak ada perubahan disimpan.");
    return;
  }

  const updated = await updateHours(baseUrl, headers, updates);
  console.log(`\nSelesai: ${updated.toLocaleString("id-ID")} baris diperbarui.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
