import { writeFile } from "node:fs/promises";

import { hotspotsListSchema } from "@/lib/validation/hotspots";

function csvCell(value: number | string) {
  if (typeof value === "number") return String(value);
  // Spreadsheet modern dapat menafsirkan nama dari sumber data sebagai rumus.
  const safeValue = /^[\s]*[=+@-]|^[\t\r\n]/u.test(value) ? "'" + value : value;
  return '"' + safeValue.replaceAll('"', '""') + '"';
}

async function main() {
  const [origin, output] = process.argv.slice(2);
  if (!origin || !output) {
    throw new Error(
      "Pemakaian: pnpm data:export-hotspots <URL situs> <file.csv>",
    );
  }

  const url = new URL("/api/v1/hotspots?limit=250", origin);
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Ekspor gagal. HTTP " + response.status);

  const { data, meta } = hotspotsListSchema.parse(await response.json());
  if (data.length !== meta.total) {
    throw new Error(
      "Hasil tidak lengkap. API hanya mengembalikan maksimal 250 kawasan.",
    );
  }

  const columns = [
    "run_id",
    "computed_at",
    "cluster_id",
    "nama_kawasan",
    "lintang",
    "bujur",
    "jumlah_tempat",
    "luas_km2",
    "tempat_per_km2",
    "kategori_dominan",
  ];
  const rows = data.map((cluster) => [
    meta.run_id,
    meta.computed_at,
    cluster.cluster_id,
    cluster.label,
    cluster.centroid.lat,
    cluster.centroid.lng,
    cluster.poi_count,
    cluster.area_km2,
    cluster.density_per_km2,
    cluster.dominant_category?.label ?? "",
  ]);

  const csv = [columns, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  await writeFile(output, "\uFEFF" + csv + "\r\n", {
    encoding: "utf8",
    flag: "wx",
  });
  console.log(meta.total + " kawasan diekspor ke " + output);
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Ekspor gagal.");
  process.exitCode = 1;
});
