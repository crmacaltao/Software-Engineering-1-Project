import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import OrganizationManagement from "../organization-management";

export default async function AdminOrganizationsPage() {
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
              Back to dashboard
            </Link>
          </section>
        </main>
      );
    }
    throw error;
  }

  const [categories, colleges, organizations] = await Promise.all([
    prisma.category.findMany({
      orderBy: { category_name: "asc" },
      select: { category_id: true, category_name: true },
    }),
    prisma.college.findMany({
      orderBy: { college_name: "asc" },
      select: { college_id: true, college_name: true },
    }),
    prisma.organization.findMany({
      orderBy: { org_name: "asc" },
      select: {
        org_id: true,
        org_name: true,
        status: true,
        _count: {
          select: {
            org_accesses: { where: { status: "APPROVED" } },
          },
        },
      },
    }),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        className="text-sm font-semibold text-forest hover:underline"
        href="/admin"
      >
        ← Back to dashboard
      </Link>
      <section className="mt-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          OSA administration
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Manage organizations
        </h1>
        <p className="mt-2 text-slate-600">
          Add organizations, manage their availability, and review their
          officers. Officers can fill in profile details after an organization
          is created.
        </p>
        <OrganizationManagement
          categories={categories.map((category) => ({
            id: category.category_id,
            name: category.category_name,
          }))}
          colleges={colleges.map((college) => ({
            id: college.college_id,
            name: college.college_name,
          }))}
          organizations={organizations.map((organization) => ({
            org_id: organization.org_id,
            org_name: organization.org_name,
            status: organization.status,
            officer_count: organization._count.org_accesses,
          }))}
        />
      </section>
    </main>
  );
}
