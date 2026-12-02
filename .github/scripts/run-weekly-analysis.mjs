const { ANALYSIS_BASE_URL: baseUrl, ANALYSIS_SECRET: secret } = process.env;

async function runAnalysis() {
  if (!baseUrl || !secret?.trim()) {
    throw new Error(
      "Isi ANALYSIS_BASE_URL dan ANALYSIS_SECRET di GitHub Actions.",
    );
  }

  const origin = URL.parse(baseUrl);
  if (origin?.protocol !== "https:" || origin.href !== `${origin.origin}/`) {
    throw new Error("ANALYSIS_BASE_URL harus berupa origin HTTPS produksi.");
  }

  let response;
  try {
    // POST bisa sudah diterima server walaupun koneksi putus. Kirim hanya sekali.
    response = await fetch(new URL("/api/v1/analysis/run", origin), {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(90_000),
      headers: {
        "content-type": "application/json",
        "x-analysis-secret": secret,
      },
      body: "{}",
    });
  } catch {
    throw new Error(
      "Request analisis gagal. Periksa log server sebelum menjalankan ulang.",
    );
  }

  if (response.status !== 200) {
    throw new Error(`Endpoint analisis mengembalikan HTTP ${response.status}.`);
  }
  const payload = await response.json().catch(() => null);
  const runId = payload?.data?.run_id;
  if (
    payload?.data?.status !== "success" ||
    typeof runId !== "string" ||
    !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(runId)
  ) {
    throw new Error(
      "Respons endpoint tidak mengonfirmasi keberhasilan analisis.",
    );
  }
  console.log(`Analisis selesai. Run ID ${runId}`);
}

try {
  await runAnalysis();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
