"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast-provider";

type Officer = {
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
  school_id: string | null;
  granted_at: string;
};

export default function OfficerManagement({
  organizationId,
  officers,
}: {
  organizationId: number;
  officers: Officer[];
}) {
  const router = useRouter();
  const showToast = useToast();
  const [removingId, setRemovingId] = useState<number | null>(null);

  async function removeOfficer(officer: Officer) {
    if (
      removingId !== null ||
      !window.confirm(
        `Remove ${officer.first_name} ${officer.last_name} as an officer? Their request history and past posts will remain.`,
      )
    ) {
      return;
    }

    setRemovingId(officer.user_id);
    try {
      const response = await fetch(
        `/api/admin/organizations/${organizationId}/officers/${officer.user_id}`,
        { method: "DELETE" },
      );
      const result = (await response.json()) as { message?: string };
      if (response.ok) {
        showToast(result.message ?? "Officer access removed.");
        router.refresh();
      } else {
        showToast(result.message ?? "Could not remove officer access.", "error");
      }
    } catch {
      showToast("Could not remove officer access. Please try again.", "error");
    } finally {
      setRemovingId(null);
    }
  }

  if (officers.length === 0) {
    return (
      <p className="mt-5 rounded-xl border border-dashed border-forest/20 bg-white p-6 text-center text-slate-600">
        This organization has no current officers.
      </p>
    );
  }

  return (
    <ul className="mt-5 divide-y divide-slate-100 rounded-2xl border border-forest/10 bg-white shadow-sm">
      {officers.map((officer) => (
        <li
          className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
          key={officer.user_id}
        >
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900">
              {officer.first_name} {officer.last_name}
            </h2>
            <p className="break-all text-sm text-slate-600">{officer.email}</p>
            <p className="text-sm text-slate-500">
              {officer.school_id ? `School ID ${officer.school_id} · ` : ""}
              Access granted {new Date(officer.granted_at).toLocaleDateString()}
            </p>
          </div>
          <button
            className="shrink-0 rounded-lg border border-red-200 px-4 py-2.5 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
            disabled={removingId !== null}
            onClick={() => void removeOfficer(officer)}
            type="button"
          >
            {removingId === officer.user_id ? "Removing…" : "Remove officer"}
          </button>
        </li>
      ))}
    </ul>
  );
}
