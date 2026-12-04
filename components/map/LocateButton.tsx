"use client";

import { Crosshair, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { UserLocation } from "./types";

export interface LocateButtonProps {
  onLocate: (location: UserLocation) => void;
  onError: (message: string) => void;
  /** Dipakai saat diremount lewat `key` untuk "Coba lagi" (PRD F1). */
  autoStart?: boolean;
}

const PERMISSION_MESSAGE =
  "Lokasi tidak aktif. Aktifkan izin lokasi di browser, atau pilih titik di peta.";
const UNAVAILABLE_MESSAGE =
  "Lokasi tidak tersedia. Coba lagi, atau pilih titik di peta.";

/** FAB "Gunakan lokasi saya" — DESIGN §4.4, PRD F1. */
export function LocateButton({
  onLocate,
  onError,
  autoStart = false,
}: LocateButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "active">("idle");
  const requestedOnStart = useRef(false);

  function handleClick() {
    if (!("geolocation" in navigator)) {
      onError(UNAVAILABLE_MESSAGE);
      return;
    }

    setStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setStatus("active");
        onLocate({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        setStatus("idle");
        onError(
          error.code === error.PERMISSION_DENIED
            ? PERMISSION_MESSAGE
            : UNAVAILABLE_MESSAGE
        );
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 30_000 }
    );
  }

  const loading = status === "loading";

  // Remount lewat `key` dari parent = percobaan ulang setelah izin ditolak.
  useEffect(() => {
    if (autoStart && !requestedOnStart.current) {
      requestedOnStart.current = true;
      handleClick();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-label="Gunakan lokasi saya"
      aria-busy={loading}
      title="Gunakan lokasi saya"
      className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-bg text-primary-700 shadow-md transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-wait"
    >
      {loading ? (
        <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin" />
      ) : (
        <Crosshair aria-hidden="true" className="h-6 w-6" />
      )}
      <span className="sr-only" aria-live="polite">
        {loading ? "Mendeteksi lokasi…" : ""}
      </span>
    </button>
  );
}
