// Konfigurasi tile peta untuk komponen client — DESIGN.md §5.
// Nilai dari env NEXT_PUBLIC_* dengan OpenStreetMap Standard sebagai default.

export const MAP_TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ||
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const MAP_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
