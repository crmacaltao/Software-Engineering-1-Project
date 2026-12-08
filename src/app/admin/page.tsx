import Link from "next/link";
import { ReportStatus, AccessRequestStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import BlockedWordManager from "./blocked-word-manager";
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
        <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-10">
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

  const [pendingRequests, pendingReports, blockedWords] = await Promise.all([
    prisma.accessRequest.count({
      where: { status: AccessRequestStatus.PENDING },
    }),
    prisma.report.count({ where: { status: ReportStatus.PENDING } }),
    prisma.blockedWord.findMany({
      orderBy: { word: "asc" },
      include: {
        user: { select: { first_name: true, last_name: true } },
      },
    }),
  ]);

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-forest/10 pb-5">
        <Link href="/" className="text-xl font-bold text-forest">
          TigerOrgs
        </Link>
        <Link
          href="/account"
          className="text-sm font-semibold text-forest hover:underline"
        >
          My account
        </Link>
      </header>

      <section className="mt-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          OSA administration
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Admin dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Review pending items and manage platform settings.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link
            className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm transition hover:border-forest/30 hover:shadow"
            href="/admin/access-requests"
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
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold text-slate-900">
          Blocked-word management
        </h2>
        <p className="mt-1 text-slate-600">
          Manage words checked against new posts and comments.
        </p>
        <BlockedWordManager
          words={blockedWords.map((item) => ({
            word_id: item.word_id,
            word: item.word,
            added_by: `${item.user.first_name} ${item.user.last_name}`,
            created_at: item.created_at.toLocaleString(),
          }))}
        />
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
