import Link from "next/link";
import { ReportStatus, AccessRequestStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TemporaryPasswordReset from "./temporary-password-reset";

export default async function AdminDashboardPage() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) {
      redirect("/login");
    }

    if (error instanceof AuthorizationError && error.statusCode === 403) {
      return (
        <main className="mx-auto flex w-full max-w-xl items-center px-4 py-10 sm:px-6">
          <section className="w-full rounded-2xl border border-forest/10 bg-white p-7 text-center shadow-sm">
            <h1 className="text-2xl font-bold text-forest">Access denied</h1>
            <p className="mt-2 text-slate-600">
              This page is available to OSA administrators only.
            </p>
            <Link
              className="mt-6 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
              href="/account"
            >
              Return to account
            </Link>
          </section>
        </main>
      );
    }

    throw error;
  }

  const [
    pendingRequests,
    pendingReports,
    organizationCount,
    activeOrganizationCount,
    blockedWordCount,
  ] = await Promise.all([
    prisma.accessRequest.count({
      where: { status: AccessRequestStatus.PENDING },
    }),
    prisma.report.count({ where: { status: ReportStatus.PENDING } }),
    prisma.organization.count(),
    prisma.organization.count({ where: { status: "ACTIVE" } }),
    prisma.blockedWord.count(),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="mt-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          OSA administration
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Review pending items and manage platform settings.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link
            className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm transition hover:border-forest/30 hover:shadow"
            href="/admin/requests"
          >
            <p className="text-sm font-semibold text-slate-600">
              Pending access requests
            </p>
            <p className="mt-2 text-3xl font-bold text-forest">
              {pendingRequests}
            </p>
            <span className="mt-2 inline-block text-sm font-semibold text-forest">
              Review requests →
            </span>
          </Link>
          <Link
            className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm transition hover:border-forest/30 hover:shadow"
            href="/admin/reports"
          >
            <p className="text-sm font-semibold text-slate-600">
              Pending reports
            </p>
            <p className="mt-2 text-3xl font-bold text-forest">
              {pendingReports}
            </p>
            <span className="mt-2 inline-block text-sm font-semibold text-forest">
              Review reports →
            </span>
          </Link>
          <Link
            className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm transition hover:border-forest/30 hover:shadow"
            href="/admin/organizations"
          >
            <p className="text-sm font-semibold text-slate-600">Organizations</p>
            <p className="mt-2 text-3xl font-bold text-forest">
              {organizationCount}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {activeOrganizationCount} active
            </p>
            <span className="mt-2 inline-block text-sm font-semibold text-forest">
              Manage organizations →
            </span>
          </Link>
          <Link
            className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm transition hover:border-forest/30 hover:shadow"
            href="/admin/blocked-words"
          >
            <p className="text-sm font-semibold text-slate-600">Blocked words</p>
            <p className="mt-2 text-3xl font-bold text-forest">
              {blockedWordCount}
            </p>
            <span className="mt-2 inline-block text-sm font-semibold text-forest">
              Manage blocked words →
            </span>
          </Link>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold text-slate-900">
          Reset a student password
        </h2>
        <p className="mt-1 text-slate-600">
          Find the student by school ID and issue a temporary password in
          person.
        </p>
        <TemporaryPasswordReset />
      </section>
    </main>
  );
}
