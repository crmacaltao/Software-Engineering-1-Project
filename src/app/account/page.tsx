import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthorizationError, requireUser } from "@/lib/auth";
import ChangePasswordForm from "./change-password-form";
import LogoutButton from "./logout-button";

export default async function AccountPage() {
  let user;

  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) {
      redirect("/login");
    }

    throw error;
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-forest/10 pb-5">
        <Link href="/" className="text-xl font-bold text-forest">
          TigerOrgs
        </Link>
        <div className="flex items-center gap-2">
          {user.role === "STUDENT" ? (
            <>
              <Link
                className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
                href="/access-requests"
              >
                My requests
              </Link>
              <Link
                className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
                href="/access-requests/new"
              >
                Request access
              </Link>
            </>
          ) : (
            <>
              <Link
                className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
                href="/admin/access-requests"
              >
                Review requests
              </Link>
              <Link
                className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
                href="/admin/reports"
              >
                Review reports
              </Link>
            </>
          )}
          <LogoutButton />
        </div>
      </header>
      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-3xl font-bold text-forest">Your account</h1>
        <p className="mt-2 text-slate-600">
          Signed in as {user.first_name} {user.last_name}
        </p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-[#f7f8f5] p-4">
            <dt className="text-sm text-slate-500">Email</dt>
            <dd className="mt-1 font-medium text-slate-900">{user.email}</dd>
          </div>
          <div className="rounded-lg bg-[#f7f8f5] p-4">
            <dt className="text-sm text-slate-500">Department</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {user.department}
            </dd>
          </div>
        </dl>
      </section>
      <section className="mt-6 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-forest">Change password</h2>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
