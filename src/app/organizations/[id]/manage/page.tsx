import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthorizationError, requireOrgOfficer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ManageOrganizationForm from "./manage-organization-form";

type ManageOrganizationPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ManageOrganizationPage({
  params,
}: ManageOrganizationPageProps) {
  const { id } = await params;
  const orgId = Number(id);
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(orgId) || orgId <= 0) {
    notFound();
  }

  try {
    await requireOrgOfficer(orgId);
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
              Only an approved officer of this organization can manage its
              profile.
            </p>
            <Link
              className="mt-6 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
              href={`/organizations/${orgId}`}
            >
              Return to organization
            </Link>
          </section>
        </main>
      );
    }

    throw error;
  }

  const [organization, categories, colleges] = await Promise.all([
    prisma.organization.findUnique({
      where: { org_id: orgId },
      select: {
        org_id: true,
        org_name: true,
        description: true,
        contact_email: true,
        contact_number: true,
        category_id: true,
        college_id: true,
      },
    }),
    prisma.category.findMany({
      orderBy: { category_name: "asc" },
      select: { category_id: true, category_name: true },
    }),
    prisma.college.findMany({
      orderBy: { college_name: "asc" },
      select: { college_id: true, college_name: true },
    }),
  ]);

  if (!organization) {
    notFound();
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-forest/10 pb-5">
        <Link href="/" className="text-xl font-bold text-forest">
          TigerOrgs
        </Link>
        <Link
          className="text-sm font-semibold text-forest hover:underline"
          href={`/organizations/${orgId}`}
        >
          View profile
        </Link>
      </header>
      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          Organization officer
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Manage organization
        </h1>
        <p className="mt-2 text-slate-600">
          Update the public details for {organization.org_name}.
        </p>
        <ManageOrganizationForm
          categories={categories}
          colleges={colleges}
          organization={organization}
        />
      </section>
    </main>
  );
}
