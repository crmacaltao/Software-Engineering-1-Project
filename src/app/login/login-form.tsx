"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";

const FIELD_CLASS =
  "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-[#1a5c36] focus:ring-2 focus:ring-[#1a5c36]/20";

export default function LoginForm({ returnTo }: { returnTo: string }) {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const passwordDialogRef = useRef<HTMLDialogElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        setMessage(result.message ?? "Sign-in failed. Please try again.");
        return;
      }

      window.location.assign(returnTo);
    } catch {
      setMessage("We could not complete the request. Please try again later.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
        <label
          className="block text-sm font-semibold text-slate-800"
          htmlFor="identifier"
        >
          Email or school ID
          <input
            className={FIELD_CLASS}
            id="identifier"
            name="identifier"
            autoComplete="username"
            maxLength={128}
            placeholder="name@gbox.ncf.edu.ph or school ID"
            required
          />
        </label>
        <div>
          <label
            className="block text-sm font-semibold text-slate-800"
            htmlFor="password"
          >
            Password
          </label>
          <span className="relative mt-2 block">
            <input
              className={`${FIELD_CLASS} mt-0 pr-16`}
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={72}
              required
            />
            <button
              aria-controls="password"
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-1 my-1 rounded-lg px-3 text-sm font-semibold text-[#1a5c36] hover:bg-[#1a5c36]/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1a5c36]"
              onClick={() => setShowPassword((visible) => !visible)}
              type="button"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </span>
        </div>
        <button
          className="w-full rounded-xl bg-[#1a5c36] px-4 py-3 font-semibold text-white transition-colors hover:bg-[#15492c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a5c36] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={submitting}
          type="submit"
        >
          {submitting ? "Logging in…" : "Log in"}
        </button>
        <p className="min-h-5 text-center text-sm text-red-700" aria-live="polite">
          {message}
        </p>
        <div className="-mt-2 text-center">
          <button
            className="rounded px-2 py-1 text-sm font-medium text-[#1a5c36] underline underline-offset-4 hover:text-[#15492c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a5c36]"
            onClick={() => passwordDialogRef.current?.showModal()}
            type="button"
          >
            Forgot password?
          </button>
        </div>
        <Link
          className="flex w-full items-center justify-center rounded-xl border border-[#1a5c36] px-4 py-3 text-center font-semibold text-[#1a5c36] transition-colors hover:bg-[#1a5c36]/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a5c36]"
          href="/register"
        >
          Create an account
        </Link>
      </form>
      <dialog
        aria-describedby="forgot-password-description"
        aria-labelledby="forgot-password-title"
        className="w-[calc(100%-2rem)] max-w-md rounded-2xl border-0 p-0 shadow-2xl backdrop:bg-black/50"
        ref={passwordDialogRef}
      >
        <div className="p-6 sm:p-7">
          <h2
            className="text-xl font-bold text-[#17251b]"
            id="forgot-password-title"
          >
            Forgot password?
          </h2>
          <p
            className="mt-3 leading-6 text-slate-700"
            id="forgot-password-description"
          >
            Forgotten passwords are reset in person. Visit the Office of Student
            Affairs with a valid ID, and OSA will set a temporary password you
            can use to log in.
          </p>
          <button
            className="mt-6 w-full rounded-xl bg-[#1a5c36] px-4 py-3 font-semibold text-white hover:bg-[#15492c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a5c36]"
            onClick={() => passwordDialogRef.current?.close()}
            type="button"
          >
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
