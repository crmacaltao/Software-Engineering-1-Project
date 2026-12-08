"use client";

import { useState, type FormEvent } from "react";
import { REPORT_REASONS } from "@/lib/reportReasons";
import { useToast } from "./toast-provider";

type ReportButtonProps =
  | { postId: number; commentId?: never }
  | { commentId: number; postId?: never };

export default function ReportButton(props: ReportButtonProps) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason || saving || submitted) {
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...props, reason, note }),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "We could not submit the report.");

      if (response.ok) {
        setSubmitted(true);
        setOpen(false);
        showToast("Report submitted for review.");
      } else {
        showToast(result.message ?? "We could not submit the report.", "error");
      }
    } catch {
      setMessage("We could not submit the report. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="text-left">
      {submitted ? (
        <p className="text-xs text-green-800" role="status">
          {message}
        </p>
      ) : (
        <>
          <button
            aria-expanded={open}
            className="text-xs font-semibold text-slate-600 hover:text-forest hover:underline"
            onClick={() => {
              setOpen((current) => !current);
              setMessage("");
            }}
            type="button"
          >
            Report
          </button>
          {open && (
            <form
              className="mt-2 w-full max-w-sm space-y-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
              onSubmit={submit}
            >
              <label className="block text-xs font-medium text-slate-700">
                Reason
                <select
                  className="mt-1 w-full rounded-md border border-slate-300 px-2 py-2 text-sm focus:border-forest focus:outline-none"
                  onChange={(event) => setReason(event.target.value)}
                  required
                  value={reason}
                >
                  <option value="">Select a reason</option>
                  {REPORT_REASONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Note (optional)
                <textarea
                  className="mt-1 w-full rounded-md border border-slate-300 px-2 py-2 text-sm focus:border-forest focus:outline-none"
                  maxLength={1000}
                  onChange={(event) => setNote(event.target.value)}
                  rows={2}
                  value={note}
                />
              </label>
              <div className="flex items-center justify-between gap-2">
                <button
                  className="rounded-md bg-forest px-3 py-1.5 text-xs font-semibold text-white hover:bg-forest/90 disabled:opacity-60"
                  disabled={saving || !reason}
                  type="submit"
                >
                  {saving ? "Sending…" : "Submit report"}
                </button>
                <button
                  className="text-xs font-medium text-slate-600 hover:underline"
                  onClick={() => setOpen(false)}
                  type="button"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          <p
            aria-live="polite"
            className={`mt-1 text-xs ${message ? "text-red-700" : ""}`}
          >
            {message}
          </p>
        </>
      )}
    </div>
  );
}
