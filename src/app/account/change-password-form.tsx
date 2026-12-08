"use client";

import { useState, type FormEvent } from "react";
import { useToast } from "@/components/toast-provider";

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20";

export default function ChangePasswordForm() {
  const showToast = useToast();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(
        result.message ??
          "We could not complete the request. Please try again later.",
      );

      if (response.ok) {
        form.reset();
        showToast("Password updated.");
      } else {
        showToast(result.message ?? "Could not update password.", "error");
      }
    } catch {
      setMessage("We could not complete the request. Please try again later.");
      showToast("Could not update password. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="mt-5 max-w-xl space-y-4" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium text-slate-700">
        Current password
        <input
          className={FIELD_CLASS}
          name="current_password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        New password
        <input
          className={FIELD_CLASS}
          name="new_password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Confirm new password
        <input
          className={FIELD_CLASS}
          name="password_confirmation"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </label>
      <button
        className="rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={submitting}
        type="submit"
      >
        {submitting ? "Updating…" : "Update password"}
      </button>
      <p className="min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
