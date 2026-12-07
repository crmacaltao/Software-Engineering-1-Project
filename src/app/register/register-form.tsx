"use client";

import { useState, type FormEvent } from "react";
import { DEPARTMENTS } from "@/lib/constants/departments";

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20";

export default function RegisterForm() {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(
        result.message ??
          "We could not complete the request. Please try again later.",
      );
    } catch {
      setMessage("We could not complete the request. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          School ID
          <input
            className={FIELD_CLASS}
            name="school_id"
            autoComplete="username"
            maxLength={64}
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Department
          <select className={FIELD_CLASS} name="department" required defaultValue="">
            <option value="" disabled>
              Select your department
            </option>
            {DEPARTMENTS.map((department) => (
              <option key={department.value} value={department.value}>
                {department.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          First name
          <input
            className={FIELD_CLASS}
            name="first_name"
            autoComplete="given-name"
            maxLength={80}
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Last name
          <input
            className={FIELD_CLASS}
            name="last_name"
            autoComplete="family-name"
            maxLength={80}
            required
          />
        </label>
      </div>
      <label className="block text-sm font-medium text-slate-700">
        NCF email
        <input
          className={FIELD_CLASS}
          name="email"
          type="email"
          autoComplete="email"
          pattern=".+@gbox\.ncf\.edu\.ph"
          maxLength={254}
          placeholder="name@gbox.ncf.edu.ph"
          required
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Password
          <input
            className={FIELD_CLASS}
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Confirm password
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
      </div>
      <button
        className="w-full rounded-lg bg-forest px-4 py-3 font-semibold text-white transition-colors hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={submitting}
        type="submit"
      >
        {submitting ? "Submitting…" : "Create account"}
      </button>
      <p className="min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
