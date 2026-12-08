import Link from "next/link";
import { ReportStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { getReportReasonLabel, isExactlyOneTarget } from "@/lib/reportReasons";
import { prisma } from "@/lib/prisma";
import ReportReviewActions from "./review-actions";

export default async function AdminReportsPage() {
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

  const reports = await prisma.report.findMany({
    where: { status: ReportStatus.PENDING },
    orderBy: { created_at: "asc" },
    include: {
      reporter: {
        select: { first_name: true, last_name: true, email: true },
      },
      post: {
        select: {
          post_id: true,
          content: true,
          post_type: true,
          organization: { select: { org_id: true, org_name: true } },
        },
      },
      comment: {
        select: {
          comment_id: true,
          content: true,
          user: { select: { first_name: true, last_name: true } },
          post: {
            select: {
              content: true,
              organization: { select: { org_id: true, org_name: true } },
            },
          },
        },
      },
    },
  });

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-8 sm:px-8">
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
          Pending reports
        </h1>
        <p className="mt-2 text-slate-600">
          Review reported posts and comments.
        </p>
        {reports.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-12 text-center">
            <h2 className="text-xl font-semibold text-forest">
              Nothing to review
            </h2>
            <p className="mt-2 text-slate-600">
              New pending reports will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {reports.map((report) => {
              const hasValidTarget = isExactlyOneTarget(
                report.post_id,
                report.comment_id,
              );
              const org =
                report.post?.organization ?? report.comment?.post.organization;

              return (
                <article
                  key={report.report_id}
                  className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-forest">
                        {report.post ? "Reported post" : "Reported comment"}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {org ? (
                          <Link
                            className="font-semibold text-forest hover:underline"
                            href={`/organizations/${org.org_id}`}
                          >
                            {org.org_name}
                          </Link>
                        ) : (
                          "Organization unavailable"
                        )}
                        {" · Reported by "}
                        {report.reporter.first_name} {report.reporter.last_name}
                        {` (${report.reporter.email})`}
                      </p>
                    </div>
                    <time
                      className="text-sm text-slate-500"
                      dateTime={report.created_at.toISOString()}
                    >
                      {report.created_at.toLocaleString()}
                    </time>
                  </div>

                  <div className="mt-4 rounded-lg bg-[#f7f8f5] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Reported content
                    </p>
                    {report.post ? (
                      <>
                        <p className="mt-1 text-xs font-medium text-slate-600">
                          {report.post.post_type}
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                          {report.post.content}
                        </p>
                      </>
                    ) : report.comment ? (
                      <>
                        <p className="mt-1 text-xs font-medium text-slate-600">
                          Comment by {report.comment.user.first_name}{" "}
                          {report.comment.user.last_name}
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                          {report.comment.content}
                        </p>
                        <p className="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-500">
                          On post: {report.comment.post.content}
                        </p>
                      </>
                    ) : (
                      <p className="mt-2 text-sm text-slate-600">
                        The reported content is no longer available.
                      </p>
                    )}
                  </div>

                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                      Reason
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-800">
                      {getReportReasonLabel(report.reason)}
                    </p>
                    {report.note && (
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {report.note}
                      </p>
                    )}
                  </div>

                  {hasValidTarget ? (
                    <ReportReviewActions reportId={report.report_id} />
                  ) : (
                    <p className="mt-4 text-sm text-red-700">
                      This report has an invalid target and cannot be reviewed.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
