import Link from "next/link";
import { AccessRequestStatus, UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import AssetImage from "@/components/asset-image";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UI_ASSETS } from "@/lib/ui-assets";

function statusStyle(status: AccessRequestStatus) {
  switch (status) {
    case AccessRequestStatus.APPROVED:
      return "bg-green-100 text-green-800";
    case AccessRequestStatus.REJECTED:
      return "bg-red-100 text-red-800";
    case AccessRequestStatus.WITHDRAWN:
      return "bg-slate-100 text-slate-700";
    default:
      return "bg-amber-100 text-amber-800";
  }
}

export default async function MyAccessRequestsPage() {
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

  const requests = await prisma.accessRequest.findMany({
    where: { user_id: user.user_id },
    orderBy: { submitted_at: "desc" },
    include: {
      organization: {
        select: { org_name: true },
      },
    },
  });

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex justify-end">
        <Link
          href="/access-requests/new"
          className="rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest/90"
        >
          New request
        </Link>
      </div>
      <section className="mt-8">
        <h1 className="text-3xl font-bold text-forest">My requests</h1>
        <p className="mt-2 text-slate-600">
          Track the status of your organization access requests.
        </p>
        {requests.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-12 text-center">
            <AssetImage
              alt=""
              className="mx-auto mb-4 h-32 w-40"
              filename={UI_ASSETS.emptyRequests}
            />
            <h2 className="text-xl font-semibold text-forest">
              No requests yet
            </h2>
            <p className="mt-2 text-slate-600">
              Submit a request to join an organization.
            </p>
            <Link
              className="mt-5 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
              href="/access-requests/new"
            >
              Request access
            </Link>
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
                    <Link
                      className="text-lg font-bold text-forest hover:underline"
                      href={`/organizations/${request.org_id}`}
                    >
                      {request.organization.org_name}
                    </Link>
                    <p className="mt-1 text-sm text-slate-600">
                      Position: {request.position}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(request.status)}`}
                  >
                    {request.status}
                  </span>
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {request.justification}
                </p>
                <p className="mt-3 text-xs text-slate-500">
                  Submitted {request.submitted_at.toLocaleDateString()}
                </p>
                {request.remarks && (
                  <div className="mt-4 rounded-lg bg-[#f7f8f5] p-3 text-sm text-slate-700">
                    <span className="font-semibold">OSA remarks: </span>
                    {request.remarks}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
