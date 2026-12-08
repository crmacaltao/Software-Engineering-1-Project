import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import OfficerManagement from "./officer-management";

type AdminOrganizationPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminOrganizationPage({
  params,
}: AdminOrganizationPageProps) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) {
      redirect("/login");
    }
    if (error instanceof AuthorizationError && error.statusCode === 403) {
      return (
        <main className="mx-auto w-full max-w-xl px-4 py-10 sm:px-6">
          <section className="rounded-2xl border border-forest/10 bg-white p-7 text-center shadow-sm">
            <h1 className="text-2xl font-bold text-forest">Access denied</h1>
            <p className="mt-2 text-slate-600">
              This page is available to OSA administrators only.
            </p>
            <Link
              className="mt-6 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
              href="/admin"
            >
              Return to dashboard
            </Link>
          </section>
        </main>
      );
    }
    throw error;
  }

  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const organizationId = Number(id);
  if (!Number.isSafeInteger(organizationId) || organizationId <= 0) notFound();

  const organization = await prisma.organization.findUnique({
    where: { org_id: organizationId },
    select: {
      org_id: true,
      org_name: true,
      status: true,
      org_accesses: {
        where: { status: "APPROVED" },
        orderBy: [{ granted_at: "asc" }, { user_id: "asc" }],
        select: {
          granted_at: true,
          user: {
            select: {
              user_id: true,
              first_name: true,
              last_name: true,
              email: true,
              school_id: true,
            },
          },
        },
      },
    },
  });
  if (!organization) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        className="text-sm font-semibold text-forest hover:underline"
        href="/admin"
      >
        ← Dashboard
      </Link>
      <section className="mt-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          Organization officers · {organization.status}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          {organization.org_name}
        </h1>
        <p className="mt-2 text-slate-600">
          Removing access does not delete the original access request or the
          officer&apos;s posts.
        </p>
        <OfficerManagement
          organizationId={organization.org_id}
          officers={organization.org_accesses.map((access) => ({
            ...access.user,
            granted_at: access.granted_at.toISOString(),
          }))}
        />
      </section>
    </main>
  );
}
