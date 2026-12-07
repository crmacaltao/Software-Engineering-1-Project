import Link from "next/link";
import { notFound } from "next/navigation";
import PostCard, { type FeedPost } from "@/components/post-card";
import { AuthorizationError, requireOrgOfficer } from "@/lib/auth";
import { getPostImageUrl } from "@/lib/post-images";
import { prisma } from "@/lib/prisma";

type OrganizationPageProps = {
  params: Promise<{ id: string }>;
};

export default async function OrganizationPage({
  params,
}: OrganizationPageProps) {
  const { id } = await params;
  const orgId = Number(id);
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(orgId) || orgId <= 0) {
    notFound();
  }

  const organization = await prisma.organization.findFirst({
    where: { org_id: orgId, status: "ACTIVE" },
    include: {
      category: true,
      college: true,
      posts: {
        where: { status: "VISIBLE", deleted_at: null },
        orderBy: { created_at: "desc" },
        take: 20,
        select: {
          post_id: true,
          org_id: true,
          content: true,
          post_type: true,
          image_path: true,
          created_at: true,
          organization: { select: { org_name: true } },
          author: { select: { first_name: true, last_name: true } },
        },
      },
    },
  });

  if (!organization) {
    notFound();
  }

  let canManage = false;
  try {
    await requireOrgOfficer(orgId);
    canManage = true;
  } catch (error) {
    if (!(error instanceof AuthorizationError)) {
      throw error;
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-forest/10 pb-5">
        <Link href="/" className="text-xl font-bold text-forest">
          TigerOrgs
        </Link>
        <Link
          className="text-sm font-semibold text-forest hover:underline"
          href="/organizations"
        >
          All organizations
        </Link>
      </header>

      <section className="mt-8 rounded-2xl border border-forest/10 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-forest">
              {organization.category.category_name}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
              {organization.org_name}
            </h1>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Link
                className="rounded-lg border border-forest/20 px-4 py-2.5 font-semibold text-forest hover:bg-forest/5"
                href={`/organizations/${orgId}/posts/new`}
              >
                Create post
              </Link>
              <Link
                className="rounded-lg border border-forest/20 px-4 py-2.5 font-semibold text-forest hover:bg-forest/5"
                href={`/organizations/${orgId}/manage`}
              >
                Manage organization
              </Link>
            </div>
          )}
        </div>
        <p className="mt-5 whitespace-pre-wrap leading-7 text-slate-700">
          {organization.description}
        </p>
        <dl className="mt-7 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-500">College</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {organization.college.college_name}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Contact email</dt>
            <dd className="mt-1 font-medium text-forest">
              <a href={`mailto:${organization.contact_email}`}>
                {organization.contact_email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Contact number</dt>
            <dd className="mt-1 font-medium text-slate-900">
              <a href={`tel:${organization.contact_number}`}>
                {organization.contact_number}
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-9">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-forest">Latest posts</h2>
            <p className="mt-1 text-sm text-slate-600">
              Recent updates shared by this organization.
            </p>
          </div>
        </div>
        {organization.posts.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-10 text-center">
            <p className="font-semibold text-forest">No posts yet</p>
            <p className="mt-1 text-sm text-slate-600">
              Check back later for updates from this organization.
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {organization.posts.map((post) => {
              const feedPost: FeedPost = {
                ...post,
                image_url: post.image_path
                  ? getPostImageUrl(post.image_path)
                  : null,
              };

              return (
                <PostCard
                  key={post.post_id}
                  canManage={canManage}
                  post={feedPost}
                />
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
