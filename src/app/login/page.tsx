import Link from "next/link";
import { getSafeReturnPath } from "@/lib/auth/redirect";
import LoginForm from "./login-form";

type LoginPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const returnTo = getSafeReturnPath(params.next);

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col px-4 py-8 sm:px-6 sm:py-10">
      <section className="rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-bold text-forest">Sign in</h1>
        <p className="mt-2 text-slate-600">
          Use your NCF email or school ID.
        </p>
        <LoginForm returnTo={returnTo} />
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
