"use client";

import { useState, type FormEvent } from "react";
import { useToast } from "@/components/toast-provider";

type OrganizationOption = {
  org_id: number;
  org_name: string;
  status: string;
};

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20";

export default function AccessRequestForm({
  organizations,
}: {
  organizations: OrganizationOption[];
}) {
  const showToast = useToast();
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const payload = Object.fromEntries(new FormData(event.currentTarget));

    try {
      const response = await fetch("/api/access-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "We could not submit your request.");
      setSubmitted(response.ok);
      if (response.ok) {
        showToast("Access request submitted.");
      } else {
        showToast(result.message ?? "We could not submit your request.", "error");
      }
    } catch {
      setMessage("We could not submit your request. Please try again.");
      setSubmitted(false);
      showToast("We could not submit your request. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium text-slate-700">
        Organization
        <select
          className={FIELD_CLASS}
          defaultValue=""
          name="org_id"
          required
        >
          <option value="" disabled>
            Choose an organization
          </option>
          {organizations.map((organization) => (
            <option key={organization.org_id} value={organization.org_id}>
              {organization.org_name}
              {organization.status === "PENDING" ? " (pending approval)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Position
        <input
          className={FIELD_CLASS}
          maxLength={120}
          minLength={2}
          name="position"
          placeholder="For example, Events Coordinator"
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Justification
        <textarea
          className={FIELD_CLASS}
          maxLength={3000}
          minLength={10}
          name="justification"
          placeholder="Explain your interest and relevant experience."
          required
          rows={5}
        />
      </label>
      <button
        className="rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={submitting || submitted}
        type="submit"
      >
        {submitting ? "Submitting…" : submitted ? "Request submitted" : "Submit request"}
      </button>
      <p className="min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
