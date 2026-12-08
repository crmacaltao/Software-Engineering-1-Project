"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { DEPARTMENTS } from "@/lib/constants/departments";

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20";

export default function RegisterForm() {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [successEmail, setSuccessEmail] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const signInButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!successEmail || !dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }
    signInButtonRef.current?.focus();
  }, [successEmail]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = formData.get("email");
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message?: string };

      if (response.ok) {
        form.reset();
        setSuccessEmail(typeof email === "string" ? email : "");
        return;
      }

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

  if (successEmail !== null) {
    return (
      <dialog
        aria-describedby="verify-email-message"
        aria-labelledby="verify-email-title"
        aria-modal="true"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/60"
        onCancel={(event) => event.preventDefault()}
        ref={dialogRef}
        role="dialog"
      >
        <div className="p-6 sm:p-8">
          <h2
            className="text-2xl font-bold text-forest"
            id="verify-email-title"
          >
            Verify your email
          </h2>
          <p
            className="mt-3 leading-7 text-slate-700"
            id="verify-email-message"
          >
            We sent a verification link to {successEmail}. Open it to activate
            your account before signing in. If you don&apos;t see it, check your
            spam folder.
          </p>
          <button
            className="mt-6 w-full rounded-lg bg-forest px-4 py-3 font-semibold text-white transition-colors hover:bg-forest/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            onClick={() => window.location.assign("/login")}
            ref={signInButtonRef}
            type="button"
          >
            Go to sign in
          </button>
        </div>
      </dialog>
    );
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
