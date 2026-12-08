import Link from "next/link";
import RegisterForm from "./register-form";

export default function RegisterPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col px-4 py-8 sm:px-6 sm:py-10">
      <section className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-bold text-forest">Create your account</h1>
        <p className="mt-2 text-slate-600">
          Register with your NCF school email to get started.
        </p>
        <RegisterForm />
        <p className="mt-6 text-sm text-slate-600">
          Already registered?{" "}
          <Link className="font-semibold text-forest underline" href="/login">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
