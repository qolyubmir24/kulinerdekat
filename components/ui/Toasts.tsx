"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

const NotifyContext = createContext<((text: string) => void) | null>(null);

export function Toasts({ children }: { children: React.ReactNode }) {
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  const notify = useCallback((text: string) => setNotice({ text }), []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <div aria-live="polite" aria-atomic="true">
        {notice && (
          <p className="pointer-events-none fixed right-4 bottom-14 z-50 max-w-[calc(100vw-2rem)] rounded-lg bg-primary-700 px-4 py-3 text-sm font-semibold text-inverse shadow-lg">
            {notice.text}
          </p>
        )}
      </div>
    </NotifyContext.Provider>
  );
}

export function useToast() {
  const notify = useContext(NotifyContext);
  if (!notify) throw new Error("Toasts belum tersedia.");
  return notify;
}
