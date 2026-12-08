"use client";

import { useState, type FormEvent } from "react";
import { useToast } from "@/components/toast-provider";

type StudentResult = {
  school_id: string;
  first_name: string;
  last_name: string;
  department: string;
};

export default function TemporaryPasswordReset() {
  const showToast = useToast();
  const [schoolId, setSchoolId] = useState("");
  const [student, setStudent] = useState<StudentResult | null>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function searchStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedSchoolId = schoolId.trim();
    if (!trimmedSchoolId || saving) {
      return;
    }

    setStudent(null);
    setConfirming(false);
    setMessage("");
    setSuccess(false);
    setSaving(true);
    try {
      const response = await fetch(
        `/api/admin/users/lookup?schoolId=${encodeURIComponent(trimmedSchoolId)}`,
        { cache: "no-store" },
      );
      const result = (await response.json()) as {
        message?: string;
        user?: StudentResult;
      };

      if (!response.ok || !result.user) {
        setMessage(result.message ?? "No student was found with that school ID.");
        showToast(result.message ?? "No student was found.", "error");
        return;
      }

      setStudent(result.user);
      setSchoolId(result.user.school_id);
      showToast("Student found. Verify their ID in person before resetting.");
    } catch {
      setMessage("Could not look up the student. Please try again.");
      showToast("Could not look up the student. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  function prepareConfirmation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!student || saving) {
      return;
    }
    if (password.length < 8 || confirmation !== password) {
      setMessage(
        "Use a temporary password with at least 8 characters and enter it the same way twice.",
      );
      return;
    }

    setMessage("");
    setConfirming(true);
  }

  async function confirmReset() {
    if (!student || saving || !confirming) {
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/users/temporary-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school_id: student.school_id,
          password,
          password_confirmation: confirmation,
          in_person_verified: true,
        }),
      });
      const result = (await response.json()) as { message?: string };
      setMessage(result.message ?? "Could not reset the password.");

      if (response.ok) {
        setSuccess(true);
        setPassword("");
        setConfirmation("");
        setConfirming(false);
        showToast("Temporary password reset.");
      } else {
        showToast(result.message ?? "Could not reset the password.", "error");
      }
    } catch {
      setMessage("Could not reset the password. Please try again.");
      showToast("Could not reset the password. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={searchStudent}>
        <label className="sr-only" htmlFor="student-school-id">
          Student school ID
        </label>
        <input
          autoComplete="off"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
          id="student-school-id"
          maxLength={64}
          onChange={(event) => {
            setSchoolId(event.target.value);
            setStudent(null);
            setConfirming(false);
            setSuccess(false);
            setMessage("");
          }}
          placeholder="Enter school ID"
          required
          value={schoolId}
        />
        <button
          className="rounded-lg bg-forest px-4 py-2.5 font-semibold text-white hover:bg-forest/90 disabled:opacity-60"
          disabled={saving || !schoolId.trim()}
          type="submit"
        >
          {saving ? "Searching…" : "Find student"}
        </button>
      </form>

      {student && (
        <div className="mt-4 rounded-xl border border-slate-200 p-4">
          <p className="font-semibold text-slate-900">
            {student.first_name} {student.last_name}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            School ID: {student.school_id} · {student.department}
          </p>

          {!success && !confirming && (
            <form className="mt-4 space-y-3" onSubmit={prepareConfirmation}>
              <label className="block text-sm font-medium text-slate-700">
                Temporary password
                <input
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none"
                  maxLength={72}
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  type="password"
                  value={password}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Confirm temporary password
                <input
                  autoComplete="new-password"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 focus:border-forest focus:outline-none"
                  maxLength={72}
                  minLength={8}
                  onChange={(event) => setConfirmation(event.target.value)}
                  required
                  type="password"
                  value={confirmation}
                />
              </label>
              <button
                className="rounded-lg border border-forest/20 px-4 py-2.5 font-semibold text-forest hover:bg-forest/5"
                type="submit"
              >
                Continue to confirmation
              </button>
            </form>
          )}

          {confirming && (
            <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
              <h3 className="font-semibold text-amber-950">
                Verify the student in person
              </h3>
              <p className="mt-1 text-sm leading-6 text-amber-900">
                Before continuing, check the student’s physical school ID and
                confirm the school ID and name above match. Only provide this
                temporary password directly to the verified student.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  className="rounded-lg bg-forest px-4 py-2.5 font-semibold text-white hover:bg-forest/90 disabled:opacity-60"
                  disabled={saving}
                  onClick={() => void confirmReset()}
                  type="button"
                >
                  {saving ? "Resetting…" : "I verified the ID — reset password"}
                </button>
                <button
                  className="rounded-lg border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-white"
                  onClick={() => setConfirming(false)}
                  type="button"
                >
                  Go back
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <p
        aria-live="polite"
        className={`mt-3 min-h-5 text-sm ${success ? "text-green-800" : "text-slate-600"}`}
      >
        {message}
      </p>
    </section>
  );
}
