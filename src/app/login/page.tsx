import Link from "next/link";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col px-5 py-10 sm:px-8">
      <Link href="/" className="text-xl font-bold text-forest">
        TigerOrgs
      </Link>
      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-bold text-forest">Sign in</h1>
        <p className="mt-2 text-slate-600">
          Use your NCF email or school ID.
        </p>
        <LoginForm />
        <p className="mt-6 text-sm text-slate-600">
          New to TigerOrgs?{" "}
          <Link
            className="font-semibold text-forest underline"
            href="/register"
          >
            Create an account
          </Link>
        </p>
      </section>
    </main>
  );
}
