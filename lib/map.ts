// Konfigurasi tile peta untuk komponen client — DESIGN.md §5.
// Nilai dari env NEXT_PUBLIC_*; fallback CARTO Positron agar peta tetap tampil
// saat env belum diisi (mis. clone repo baru).

export const MAP_TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ||
  "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

export const MAP_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, © <a href="https://carto.com/attribution/">CARTO</a>';
