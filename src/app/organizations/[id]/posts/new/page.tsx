import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthorizationError, requireOrgOfficer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PostForm from "../post-form";

export default async function NewPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
      notFound();
    }
    throw error;
  }

  const organization = await prisma.organization.findFirst({
    where: { org_id: orgId, status: "ACTIVE" },
    select: { org_name: true },
  });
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
          Return to organization
        </Link>
      </header>
      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          {organization.org_name}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Create a post</h1>
        <PostForm mode="create" orgId={orgId} />
      </section>
    </main>
  );
}
