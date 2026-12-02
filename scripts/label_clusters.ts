// Penamaan kawasan hotspot (ARCHITECTURE.md §5.2).
import { parseArgs } from "node:util";

import { ANALYSIS_PARAMS, getSupabasePublicEnv } from "@/lib/config";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { hotspotsListSchema } from "@/lib/validation/hotspots";
import { loadEnv } from "@/scripts/lib/env";
import {
  areaName,
  createGeocoder,
  loadClusterAddress,
} from "@/scripts/lib/cluster-geocode";

const MAX_LOOKUPS = 25;
const MAX_CLUSTERS = 250;

async function main() {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean" },
      apply: { type: "boolean" },
      limit: { type: "string" },
    },
  });
  if (values["dry-run"] && values.apply) {
    throw new Error("Pilih --dry-run atau --apply.");
  }
  const limit = Number(values.limit ?? MAX_LOOKUPS);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LOOKUPS) {
    throw new Error("--limit harus antara 1 dan 25.");
  }

  loadEnv();
  const { data, error } = await getSupabasePublicClient().rpc("hotspots_list", {
    p_min_places: ANALYSIS_PARAMS.HOTSPOT_CLUSTER_MIN_POI,
    p_sort: "places",
    p_limit: MAX_CLUSTERS,
  });
  if (error) throw new Error("Daftar klaster gagal dibaca.");
  if (data === null) throw new Error("Belum ada run analisis sukses.");

  const { data: hotspots, meta } = hotspotsListSchema.parse(data);
  const pending = hotspots.filter(
    (cluster) => cluster.label === `Klaster #${cluster.cluster_id}`,
  );
  console.info(
    `Run ${meta.run_id}: ${pending.length} kandidat label dari ${hotspots.length} hotspot.`,
  );
  if (meta.total > hotspots.length) {
    throw new Error(
      "Daftar klaster terpotong. Periksa limit daftar sebelum memberi label.",
    );
  }
  if (!values.apply || pending.length === 0) return;

  const { NEXT_PUBLIC_SUPABASE_URL: url } = getSupabasePublicEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diisi.");
  const geocoder = createGeocoder(
    process.env.NOMINATIM_BASE_URL,
    process.env.NOMINATIM_USER_AGENT,
  );
  const supabase = getSupabaseAdminClient(url, key);
  let updated = 0;
  let requests = 0;

  for (const cluster of pending) {
    const found = await loadClusterAddress(
      supabase,
      geocoder,
      cluster.centroid,
      requests < limit,
    );
    if (found === null) {
      console.info(
        "Batas lookup baru tercapai. Jalankan kembali untuk melanjutkan.",
      );
      break;
    }
    if (!found.cached) requests += 1;

    const label = areaName(found.address);
    if (label === null) continue;

    const { data: row, error: updateError } = await supabase
      .from("hotspot_clusters")
      .update({ label })
      .eq("run_id", meta.run_id)
      .eq("cluster_id", cluster.cluster_id)
      .is("label", null)
      .select("cluster_id")
      .maybeSingle();
    if (updateError)
      throw new Error(`Gagal menyimpan label klaster #${cluster.cluster_id}.`);
    if (row) {
      updated += 1;
      console.info(`Klaster #${row.cluster_id}: ${label}`);
    }
  }

  console.info(
    `${updated} label disimpan, ${requests} lookup baru. Atribusi: © OpenStreetMap contributors.`,
  );
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "Penamaan klaster gagal.",
  );
  process.exitCode = 1;
});
