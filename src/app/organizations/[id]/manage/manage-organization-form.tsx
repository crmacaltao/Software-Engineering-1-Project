"use client";

import { useState, type FormEvent } from "react";
import { useToast } from "@/components/toast-provider";

type OrganizationValues = {
  org_id: number;
  org_name: string;
  description: string | null;
  contact_email: string | null;
  contact_number: string | null;
  category_id: number;
  college_id: number;
};

type ManageOrganizationFormProps = {
  organization: OrganizationValues;
  categories: Array<{ category_id: number; category_name: string }>;
  colleges: Array<{ college_id: number; college_name: string }>;
};

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20";

export default function ManageOrganizationForm({
  organization,
  categories,
  colleges,
}: ManageOrganizationFormProps) {
  const showToast = useToast();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch(
        `/api/organizations/${organization.org_id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = (await response.json()) as { message?: string };
      setMessage(
        result.message ??
          "We could not save the profile. Please try again later.",
      );
      if (response.ok) {
        showToast("Organization profile saved.");
      } else {
        showToast(result.message ?? "Could not save the profile.", "error");
      }
    } catch {
      setMessage("We could not save the profile. Please try again later.");
      showToast("Could not save the profile. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium text-slate-700">
        Organization name
        <input
          className={FIELD_CLASS}
          defaultValue={organization.org_name}
          maxLength={150}
          name="org_name"
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Description (optional)
        <textarea
          className={FIELD_CLASS}
          defaultValue={organization.description ?? ""}
          maxLength={5000}
          name="description"
          placeholder="Add a description for your organization"
          rows={5}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Contact email (optional)
          <input
            className={FIELD_CLASS}
            defaultValue={organization.contact_email ?? ""}
            maxLength={254}
            name="contact_email"
            placeholder="organization@example.edu.ph"
            type="email"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Contact number (optional)
          <input
            className={FIELD_CLASS}
            defaultValue={organization.contact_number ?? ""}
            maxLength={40}
            name="contact_number"
            placeholder="Add a contact number"
            type="tel"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Category
          <select
            className={FIELD_CLASS}
            defaultValue={organization.category_id}
            name="category_id"
            required
          >
            {categories.map((option) => (
              <option
                key={option.category_id}
                value={option.category_id}
              >
                {option.category_name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          College
          <select
            className={FIELD_CLASS}
            defaultValue={organization.college_id}
            name="college_id"
            required
          >
            {colleges.map((option) => (
              <option
                key={option.college_id}
                value={option.college_id}
              >
                {option.college_name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button
        className="rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={saving}
        type="submit"
      >
        {saving ? "Saving…" : "Save profile"}
      </button>
      <p className="min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
