// Pin SVG Leaflet dipakai peta utama & mini-map. Hanya boleh diimpor dari modul
// peta yang dimuat dinamis (AGENTS.md §5.3).
import L from "leaflet";

export function createPinIcon(color: string, active = false) {
  return L.divIcon({
    className: `kd-marker${active ? " kd-marker--active" : ""}`,
    html:
      `<svg width="28" height="36" viewBox="0 0 28 36" aria-hidden="true" focusable="false">` +
      `<path d="M14 1C7 1 1.5 6.6 1.5 13.5c0 9.4 12.5 20.3 12.5 20.3s12.5-10.9 12.5-20.3C26.5 6.6 21 1 14 1Z" ` +
      `fill="${color}" stroke="white" stroke-width="1.5"/>` +
      `<circle cx="14" cy="13.5" r="4.5" fill="white"/>` +
      `</svg>`,
    iconSize: [28, 36],
    iconAnchor: [14, 36],
  });
}
