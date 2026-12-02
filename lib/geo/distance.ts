// Jarak great-circle untuk detail tempat — API.md §3.3 (`distance_m`).
// Cukup akurat (<0,5%) untuk jarak kota; tidak menggantikan PostGIS di query.
const EARTH_RADIUS_M = 6371008.8;

export interface Coordinate {
  lat: number;
  lng: number;
}

export function haversineMeters(a: Coordinate, b: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}
