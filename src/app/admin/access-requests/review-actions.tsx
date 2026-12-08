"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast-provider";

export default function AccessRequestReviewActions({
  requestId,
}: {
  requestId: number;
}) {
  const router = useRouter();
  const showToast = useToast();
  const [remarks, setRemarks] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function review(decision: "APPROVED" | "REJECTED") {
    const trimmedRemarks = remarks.trim();
    if (decision === "REJECTED" && !trimmedRemarks) {
      setMessage("Remarks are required when rejecting a request.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/access-requests/${requestId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ decision, remarks: trimmedRemarks }),
        },
      );
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "We could not review this request.");

      if (response.ok) {
        showToast(result.message ?? `Request ${decision.toLowerCase()}.`);
        router.refresh();
      } else {
        showToast(result.message ?? "We could not review this request.", "error");
      }
    } catch {
      setMessage("We could not review this request. Please try again.");
      showToast("We could not review this request. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-5 border-t border-slate-100 pt-4">
      <label className="block text-sm font-medium text-slate-700">
        Remarks
        <textarea
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
          maxLength={2000}
          onChange={(event) => setRemarks(event.target.value)}
          placeholder="Required when rejecting"
          rows={2}
          value={remarks}
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-3">
        <button
          className="rounded-lg bg-forest px-4 py-2.5 font-semibold text-white hover:bg-forest/90 disabled:opacity-60"
          disabled={saving}
          onClick={() => review("APPROVED")}
          type="button"
        >
          Approve
        </button>
        <button
          className="rounded-lg border border-red-300 px-4 py-2.5 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
          disabled={saving}
          onClick={() => review("REJECTED")}
          type="button"
        >
          Reject
        </button>
      </div>
      <p className="mt-2 min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
