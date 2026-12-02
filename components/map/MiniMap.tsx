"use client";

// Wrapper dinamis Leaflet untuk mini-map detail — DESIGN §3.4.
import dynamic from "next/dynamic";

import { MapSkeleton } from "./MapSkeleton";
import type { MiniMapSceneProps } from "./MiniMapScene";

const DynamicMiniMapScene = dynamic(() => import("./MiniMapScene"), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

export function MiniMap(props: MiniMapSceneProps) {
  return <DynamicMiniMapScene {...props} />;
}
