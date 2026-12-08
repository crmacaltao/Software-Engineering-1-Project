"use client";

import { useState, type FormEvent } from "react";

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20";

export default function LoginForm({ returnTo }: { returnTo: string }) {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        setMessage(result.message ?? "Sign-in failed. Please try again.");
        return;
      }

      window.location.assign(returnTo);
    } catch {
      setMessage("We could not complete the request. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium text-slate-700">
        Email or school ID
        <input
          className={FIELD_CLASS}
          name="identifier"
          autoComplete="username"
          maxLength={128}
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Password
        <input
          className={FIELD_CLASS}
          name="password"
          type="password"
          autoComplete="current-password"
          maxLength={72}
          required
        />
      </label>
      <button
        className="w-full rounded-lg bg-forest px-4 py-3 font-semibold text-white transition-colors hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={submitting}
        type="submit"
      >
        {submitting ? "Signing in…" : "Sign in"}
      </button>
      <p className="min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
