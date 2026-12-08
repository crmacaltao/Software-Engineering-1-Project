import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { AuthorizationError, requireUser } from "@/lib/auth";
import {
  AccessRequestApplication,
  AccessRequestHistory,
} from "@/app/access-requests/request-sections";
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
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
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
      {user.role === UserRole.STUDENT && (
        <section className="mt-6 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-bold text-forest">
            Apply as an Organization officer
          </h2>
          <p className="mt-2 text-slate-600">
            Select an organization to send an access request to OSA. If
            approved, you will receive officer access for that organization.
          </p>
          <AccessRequestApplication />
          <AccessRequestHistory userId={user.user_id} />
        </section>
      )}
      <div className="mt-8 flex justify-end">
        <LogoutButton />
      </div>
    </main>
  );
}
