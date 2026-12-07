import Link from "next/link";
import { AccessRequestStatus } from "@prisma/client";
import { redirect } from "next/navigation";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AccessRequestReviewActions from "./review-actions";

export default async function AdminAccessRequestsPage() {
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

  const requests = await prisma.accessRequest.findMany({
    where: { status: AccessRequestStatus.PENDING },
    orderBy: { submitted_at: "asc" },
    include: {
      user: {
        select: {
          first_name: true,
          last_name: true,
          email: true,
          school_id: true,
          department: true,
        },
      },
      organization: {
        select: { org_name: true },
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
          Pending access requests
        </h1>
        <p className="mt-2 text-slate-600">
          Review student requests to join an organization.
        </p>
        {requests.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-12 text-center">
            <h2 className="text-xl font-semibold text-forest">
              Nothing to review
            </h2>
            <p className="mt-2 text-slate-600">
              New pending access requests will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {requests.map((request) => (
              <article
                key={request.request_id}
                className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-forest">
                      {request.organization.org_name}
                    </h2>
                    <p className="mt-1 font-medium text-slate-900">
                      {request.user.first_name} {request.user.last_name}
                    </p>
                    <p className="text-sm text-slate-600">
                      {request.user.email}
                      {request.user.school_id
                        ? ` · ${request.user.school_id}`
                        : ""}
                      {` · ${request.user.department}`}
                    </p>
                  </div>
                  <p className="text-sm text-slate-500">
                    Submitted {request.submitted_at.toLocaleDateString()}
                  </p>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg bg-[#f7f8f5] p-3">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Requested position
                    </p>
                    <p className="mt-1 font-medium text-slate-900">
                      {request.position}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#f7f8f5] p-3">
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      Justification
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {request.justification}
                    </p>
                  </div>
                </div>
                <AccessRequestReviewActions requestId={request.request_id} />
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
