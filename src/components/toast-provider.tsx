"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ToastKind = "success" | "error";
type ToastMessage = { id: number; kind: ToastKind; text: string };
type ToastContextValue = (text: string, kind?: ToastKind) => void;

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) {
    throw new Error("useToast must be used within ToastProvider.");
  }
  return showToast;
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const showToast = useCallback((text: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, kind, text }]);
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) =>
      window.setTimeout(
        () =>
          setToasts((current) =>
            current.filter((item) => item.id !== toast.id),
          ),
        5000,
      ),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [toasts]);

  const contextValue = useMemo(() => showToast, [showToast]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed right-3 top-24 z-50 flex w-[calc(100%-1.5rem)] max-w-sm flex-col gap-2 sm:right-6"
        role="region"
      >
        {toasts.map((toast) => (
          <div
            aria-live={toast.kind === "error" ? "assertive" : "polite"}
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
              toast.kind === "error"
                ? "border-red-200 bg-white text-red-800"
                : "border-green-200 bg-white text-green-900"
            }`}
            key={toast.id}
            role={toast.kind === "error" ? "alert" : "status"}
          >
            <span>{toast.text}</span>
            <button
              aria-label="Dismiss notification"
              className="shrink-0 font-semibold opacity-70 hover:opacity-100"
              onClick={() =>
                setToasts((current) =>
                  current.filter((item) => item.id !== toast.id),
                )
              }
              type="button"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
