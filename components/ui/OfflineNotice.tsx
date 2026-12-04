"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

const online = () => navigator.onLine;
const onlineOnServer = () => true;

export function OfflineNotice() {
  const isOnline = useSyncExternalStore(subscribe, online, onlineOnServer);
  return (
    <div
      role="status"
      className={
        isOnline
          ? "sr-only"
          : "fixed inset-x-0 bottom-0 z-50 border-t border-border bg-butter px-4 py-2 text-center text-sm font-medium text-primary-700"
      }
    >
      {isOnline
        ? ""
        : "Kamu sedang offline. Sambungkan internet untuk memuat data baru."}
    </div>
  );
}
