import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthorizationError, requireOrgOfficer } from "@/lib/auth";
import { getPostImageUrl } from "@/lib/post-images";
import { prisma } from "@/lib/prisma";
import PostForm from "../../post-form";

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string; postId: string }>;
}) {
  const { id, postId: postIdValue } = await params;
  const orgId = Number(id);
  const postId = Number(postIdValue);
  if (
    !/^\d+$/.test(id) ||
    !/^\d+$/.test(postIdValue) ||
    !Number.isSafeInteger(orgId) ||
    orgId <= 0 ||
    !Number.isSafeInteger(postId) ||
    postId <= 0
  ) {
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

  const post = await prisma.post.findFirst({
    where: {
      post_id: postId,
      org_id: orgId,
      deleted_at: null,
      status: { not: "REMOVED" },
    },
    select: {
      content: true,
      post_type: true,
      image_path: true,
      organization: { select: { org_name: true } },
    },
  });
  if (!post) {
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
          {post.organization.org_name}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Edit post</h1>
        <PostForm
          currentImageUrl={
            post.image_path ? getPostImageUrl(post.image_path) : null
          }
          initialContent={post.content}
          initialPostType={post.post_type}
          mode="edit"
          orgId={orgId}
          postId={postId}
        />
      </section>
    </main>
  );
}
