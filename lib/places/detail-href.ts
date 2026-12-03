import type { PlaceDetailQuery } from "@/lib/validation/places";

export function placeDetailHref(
  placeId: string,
  coordinates: PlaceDetailQuery,
  reviewPage = 1,
  section?: "reviews-heading" | "review-list-heading",
) {
  const params = new URLSearchParams();
  if (coordinates.lat !== undefined && coordinates.lng !== undefined) {
    params.set("lat", String(coordinates.lat));
    params.set("lng", String(coordinates.lng));
  }
  if (reviewPage > 1) params.set("review_page", String(reviewPage));
  return `/place/${placeId}${params.size ? `?${params}` : ""}${section ? `#${section}` : ""}`;
}
