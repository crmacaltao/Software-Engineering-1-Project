import Link from "next/link";
import { AccessRequestStatus, OrganizationStatus } from "@prisma/client";
import AssetImage from "@/components/asset-image";
import { prisma } from "@/lib/prisma";
import { UI_ASSETS } from "@/lib/ui-assets";
import AccessRequestForm from "./new/request-form";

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

export async function AccessRequestApplication() {
  const organizations = await prisma.organization.findMany({
    where: {
      status: {
        in: [OrganizationStatus.ACTIVE, OrganizationStatus.PENDING],
      },
    },
    orderBy: { org_name: "asc" },
    select: { org_id: true, org_name: true, status: true },
  });

  if (organizations.length === 0) {
    return (
      <div className="mt-7 rounded-xl bg-[#f7f8f5] p-5 text-slate-600">
        There are no active or pending organizations accepting requests right
        now.
      </div>
    );
  }

  return <AccessRequestForm organizations={organizations} />;
}

export async function AccessRequestHistory({
  userId,
  showNewRequestLink = false,
}: {
  userId: number;
  showNewRequestLink?: boolean;
}) {
  const requests = await prisma.accessRequest.findMany({
    where: { user_id: userId },
    orderBy: { submitted_at: "desc" },
    include: {
      organization: {
        select: { org_name: true },
      },
    },
  });

  return (
    <section className="mt-8 border-t border-slate-100 pt-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-forest">My requests</h3>
          <p className="mt-2 text-sm text-slate-600">
            Track the status of your organization access requests.
          </p>
        </div>
        {showNewRequestLink && (
          <Link
            href="/access-requests/new"
            className="rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest/90"
          >
            New request
          </Link>
        )}
      </div>
      {requests.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-10 text-center">
          <AssetImage
            alt=""
            className="mx-auto mb-4 h-32 w-40"
            filename={UI_ASSETS.emptyRequests}
          />
          <h4 className="text-lg font-semibold text-forest">No requests yet</h4>
          <p className="mt-2 text-slate-600">
            Submit a request to join an organization.
          </p>
          {showNewRequestLink && (
            <Link
              className="mt-5 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
              href="/access-requests/new"
            >
              Request access
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {requests.map((request) => (
            <article
              key={request.request_id}
              className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <Link
                  className="text-lg font-bold text-forest hover:underline"
                  href={`/organizations/${request.org_id}`}
                >
                  {request.organization.org_name}
                </Link>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(request.status)}`}
                >
                  {request.status}
                </span>
              </div>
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
  );
}
