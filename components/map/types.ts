// Tipe bersama peta. Dipisah dari modul Leaflet agar bisa diimpor aman oleh
// komponen yang dirender di server (AGENTS.md §5.3).
export interface LatLng {
  lat: number;
  lng: number;
}

export interface UserLocation extends LatLng {
  accuracy: number;
}
