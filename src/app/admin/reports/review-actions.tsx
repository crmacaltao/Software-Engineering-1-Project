"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast-provider";

type ReviewAction = "HIDE" | "REMOVE" | "DISMISS";

export default function ReportReviewActions({
  reportId,
  contentAvailable,
}: {
  reportId: number;
  contentAvailable: boolean;
}) {
  const router = useRouter();
  const showToast = useToast();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function review(action: ReviewAction) {
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch(`/api/admin/reports/${reportId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "We could not review this report.");

      if (response.ok) {
        showToast(result.message ?? "Report reviewed.");
        router.refresh();
      } else {
        showToast(result.message ?? "We could not review this report.", "error");
      }
    } catch {
      setMessage("We could not review this report. Please try again.");
      showToast("We could not review this report. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <div className="flex flex-wrap gap-3">
        {contentAvailable && (
          <>
            <button
              className="rounded-lg bg-amber-700 px-4 py-2.5 font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              disabled={saving}
              onClick={() => review("HIDE")}
              type="button"
            >
              Hide content
            </button>
            <button
              className="rounded-lg bg-red-700 px-4 py-2.5 font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              disabled={saving}
              onClick={() => review("REMOVE")}
              type="button"
            >
              Remove content
            </button>
          </>
        )}
        <button
          className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          disabled={saving}
          onClick={() => review("DISMISS")}
          type="button"
        >
          Dismiss
        </button>
      </div>
      {!contentAvailable && (
        <p className="mt-2 text-sm text-slate-600">
          The content has been removed under the retention policy; this report
          can still be dismissed.
        </p>
      )}
      <p className="mt-2 min-h-5 text-sm text-slate-600" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
