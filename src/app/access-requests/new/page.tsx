import Link from "next/link";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { AccessRequestApplication } from "../request-sections";

export default async function NewAccessRequestPage() {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) {
      redirect("/login");
    }
    throw error;
  }

  if (user.role !== UserRole.STUDENT) {
    redirect("/admin/access-requests");
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex justify-end">
        <Link
          href="/access-requests"
          className="text-sm font-semibold text-forest hover:underline"
        >
          My requests
        </Link>
      </div>
      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          Get involved
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Request organization access
        </h1>
        <p className="mt-2 text-slate-600">
          Choose an organization to send your access request to OSA for review.
        </p>
        <AccessRequestApplication />
      </section>
    </main>
  );
}
