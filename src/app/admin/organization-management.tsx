"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { OrganizationStatus } from "@prisma/client";
import { useToast } from "@/components/toast-provider";

type OrganizationRow = {
  org_id: number;
  org_name: string;
  status: OrganizationStatus;
  officer_count: number;
};

type SelectOption = {
  id: number;
  name: string;
};

export default function OrganizationManagement({
  organizations,
  categories,
  colleges,
}: {
  organizations: OrganizationRow[];
  categories: SelectOption[];
  colleges: SelectOption[];
}) {
  const router = useRouter();
  const showToast = useToast();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [deletingOrganization, setDeletingOrganization] =
    useState<OrganizationRow | null>(null);
  const [confirmationName, setConfirmationName] = useState("");

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setMessage("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      org_name: formData.get("org_name"),
      description: formData.get("description"),
      category_id: formData.get("category_id"),
      college_id: formData.get("college_id"),
      contact_email: formData.get("contact_email"),
      contact_number: formData.get("contact_number"),
    };

    try {
      const response = await fetch("/api/admin/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "Could not add the organization.");

      if (response.ok) {
        form.reset();
        showToast(result.message ?? "Organization added.");
        router.refresh();
      } else {
        showToast(result.message ?? "Could not add the organization.", "error");
      }
    } catch {
      setMessage("Could not add the organization. Please try again.");
      showToast("Could not add the organization. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(organization: OrganizationRow) {
    if (saving) return;
    const nextStatus =
      organization.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const action = nextStatus === "ACTIVE" ? "Reactivate" : "Deactivate";
    if (!window.confirm(`${action} "${organization.org_name}"?`)) return;

    setSaving(true);
    try {
      const response = await fetch(
        `/api/admin/organizations/${organization.org_id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const result = (await response.json()) as { message?: string };
      if (response.ok) {
        showToast(result.message ?? `Organization ${action.toLowerCase()}d.`);
        router.refresh();
      } else {
        showToast(result.message ?? "Could not update the organization.", "error");
      }
    } catch {
      showToast("Could not update the organization. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !deletingOrganization ||
      confirmationName.trim() !== deletingOrganization.org_name ||
      saving
    ) {
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        `/api/admin/organizations/${deletingOrganization.org_id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            confirmation_name: confirmationName.trim(),
          }),
        },
      );
      const result = (await response.json()) as { message?: string };
      if (response.ok) {
        showToast(result.message ?? "Organization deleted.");
        setDeletingOrganization(null);
        setConfirmationName("");
        router.refresh();
      } else {
        showToast(result.message ?? "Could not delete the organization.", "error");
      }
    } catch {
      showToast("Could not delete the organization. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form
        className="mt-4 grid gap-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-sm sm:grid-cols-2"
        onSubmit={createOrganization}
      >
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">
          Organization name
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            maxLength={150}
            name="org_name"
            required
          />
        </label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">
          Description
          <textarea
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            maxLength={5000}
            name="description"
            required
            rows={4}
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Category
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            defaultValue=""
            name="category_id"
            required
          >
            <option disabled value="">
              Choose a category
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          College
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            defaultValue=""
            name="college_id"
            required
          >
            <option disabled value="">
              Choose a college
            </option>
            {colleges.map((college) => (
              <option key={college.id} value={college.id}>
                {college.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Contact email
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            maxLength={254}
            name="contact_email"
            required
            type="email"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Contact number
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
            maxLength={40}
            name="contact_number"
            required
            type="tel"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            className="w-full rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90 disabled:opacity-60 sm:w-auto"
            disabled={saving}
            type="submit"
          >
            {saving ? "Saving…" : "Add active organization"}
          </button>
          <p aria-live="polite" className="mt-2 min-h-5 text-sm text-slate-600">
            {message}
          </p>
        </div>
      </form>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-forest/10 bg-white shadow-sm">
        {organizations.length === 0 ? (
          <p className="p-6 text-center text-slate-600">
            No organizations have been added yet.
          </p>
        ) : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#f7f8f5] text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3" scope="col">Organization</th>
                <th className="px-4 py-3" scope="col">Status</th>
                <th className="px-4 py-3" scope="col">Officers</th>
                <th className="px-4 py-3" scope="col">Management</th>
                <th className="px-4 py-3" scope="col">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {organizations.map((organization) => (
                <tr key={organization.org_id}>
                  <th className="px-4 py-4 font-semibold text-slate-900" scope="row">
                    {organization.org_name}
                  </th>
                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                        organization.status === "ACTIVE"
                          ? "bg-green-50 text-green-800"
                          : organization.status === "INACTIVE"
                            ? "bg-slate-100 text-slate-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {organization.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-slate-700">
                    {organization.officer_count}
                  </td>
                  <td className="px-4 py-4">
                    <Link
                      className="font-semibold text-forest underline-offset-2 hover:underline"
                      href={`/admin/organizations/${organization.org_id}`}
                    >
                      Manage officers
                    </Link>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        className="rounded-lg border border-forest/20 px-3 py-2 font-semibold text-forest hover:bg-forest/5 disabled:opacity-60"
                        disabled={saving}
                        onClick={() => void updateStatus(organization)}
                        type="button"
                      >
                        {organization.status === "ACTIVE"
                          ? "Deactivate"
                          : "Reactivate"}
                      </button>
                      <button
                        className="rounded-lg border border-red-200 px-3 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        disabled={saving}
                        onClick={() => {
                          setDeletingOrganization(organization);
                          setConfirmationName("");
                        }}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {deletingOrganization && (
        <div
          aria-labelledby="delete-organization-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
        >
          <form
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
            onSubmit={deleteOrganization}
          >
            <h2
              className="text-xl font-bold text-slate-900"
              id="delete-organization-title"
            >
              Permanently delete {deletingOrganization.org_name}?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              This removes its posts, comments, officers, access requests, and
              post images. Report history is retained. Type the organization
              name to confirm.
            </p>
            <label className="mt-4 block text-sm font-medium text-slate-700">
              Organization name
              <input
                autoFocus
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                onChange={(event) => setConfirmationName(event.target.value)}
                value={confirmationName}
              />
            </label>
            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
                disabled={saving}
                onClick={() => {
                  setDeletingOrganization(null);
                  setConfirmationName("");
                }}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-red-700 px-4 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                disabled={
                  saving ||
                  confirmationName.trim() !== deletingOrganization.org_name
                }
                type="submit"
              >
                {saving ? "Deleting…" : "Delete permanently"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
