const base = new URL(process.argv[2] ?? "https://kulinerdekat.vercel.app");

async function get(path) {
  const response = await fetch(new URL(path, base), {
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok)
    throw new Error(path + " mengembalikan HTTP " + response.status);
  return response;
}

try {
  const [landing, health, hotspots] = await Promise.all([
    get("/"),
    get("/api/v1/health").then((response) => response.json()),
    get("/api/v1/hotspots?limit=250").then((response) => response.json()),
  ]);

  if (!(await landing.text()).includes("KulinerDekat"))
    throw new Error("Beranda tidak teridentifikasi.");
  if (health.data?.status !== "ok" || !health.data.place_count)
    throw new Error("Data tempat makan belum siap.");
  if (!Array.isArray(hotspots.data) || !hotspots.data.length)
    throw new Error("Data kawasan belum siap.");

  console.log(
    "Siap demo: " +
      health.data.place_count +
      " tempat aktif, " +
      hotspots.data.length +
      " kawasan kuliner.",
  );
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Pemeriksaan demo gagal.",
  );
  process.exitCode = 1;
}
