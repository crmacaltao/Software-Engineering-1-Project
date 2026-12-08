"use client";

import { useState } from "react";
import { useToast } from "@/components/toast-provider";

export default function LogoutButton({ menu = false }: { menu?: boolean }) {
  const showToast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  async function logout() {
    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) {
        window.location.assign("/login");
        return;
      }
      setMessage("We could not sign you out. Please try again.");
    } catch {
      setMessage("We could not sign you out. Please try again.");
      showToast("We could not sign you out. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={menu ? "w-full" : "text-right"}>
      <button
        className={`rounded-lg border border-forest/20 px-4 py-2 font-semibold text-forest hover:bg-forest/5 disabled:opacity-60 ${
          menu ? "w-full text-left" : ""
        }`}
        disabled={submitting}
        onClick={logout}
        type="button"
      >
        {submitting ? "Signing out…" : "Sign out"}
      </button>
      <p className="mt-1 text-xs text-red-700" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
