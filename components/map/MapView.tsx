"use client";

// Leaflet hanya boleh diimpor dinamis (AGENTS.md §5.3): wrapper ini yang
// dipakai halaman, bukan MapScene langsung.
import dynamic from "next/dynamic";

import { MapSkeleton } from "./MapSkeleton";
import type { MapSceneProps } from "./MapScene";

const DynamicMapScene = dynamic(() => import("./MapScene"), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

export type MapViewProps = MapSceneProps;

export function MapView(props: MapViewProps) {
  return <DynamicMapScene {...props} />;
}
