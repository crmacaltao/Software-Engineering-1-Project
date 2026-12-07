import Link from "next/link";
import { redirect } from "next/navigation";
import { OrganizationStatus, UserRole } from "@prisma/client";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AccessRequestForm from "./request-form";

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

  const organizations = await prisma.organization.findMany({
    where: {
      status: {
        in: [OrganizationStatus.ACTIVE, OrganizationStatus.PENDING],
      },
    },
    orderBy: { org_name: "asc" },
    select: { org_id: true, org_name: true, status: true },
  });

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-forest/10 pb-5">
        <Link href="/" className="text-xl font-bold text-forest">
          TigerOrgs
        </Link>
        <Link
          href="/access-requests"
          className="text-sm font-semibold text-forest hover:underline"
        >
          My requests
        </Link>
      </header>
      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          Get involved
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Request organization access
        </h1>
        <p className="mt-2 text-slate-600">
          Tell OSA which organization you want to join and the position you are
          requesting.
        </p>
        {organizations.length === 0 ? (
          <div className="mt-7 rounded-xl bg-[#f7f8f5] p-5 text-slate-600">
            There are no active or pending organizations accepting requests
            right now.
          </div>
        ) : (
          <AccessRequestForm organizations={organizations} />
        )}
      </section>
    </main>
  );
}
