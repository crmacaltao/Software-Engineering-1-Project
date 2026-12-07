import Link from "next/link";
import { ContentStatus, OrganizationStatus } from "@prisma/client";
import type { FeedPost } from "@/components/post-card";
import { getPostImageUrl } from "@/lib/post-images";
import { prisma } from "@/lib/prisma";
import FeedLoadMore from "./feed-load-more";

const FEED_PAGE_SIZE = 10;

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const posts = await prisma.post.findMany({
    where: {
      status: ContentStatus.VISIBLE,
      deleted_at: null,
      organization: { status: OrganizationStatus.ACTIVE },
    },
    orderBy: [{ created_at: "desc" }, { post_id: "desc" }],
    take: FEED_PAGE_SIZE + 1,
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
  });

  const hasMore = posts.length > FEED_PAGE_SIZE;
  const visiblePosts: FeedPost[] = posts
    .slice(0, FEED_PAGE_SIZE)
    .map((post) => ({
      ...post,
      image_url: post.image_path ? getPostImageUrl(post.image_path) : null,
    }));
  const nextCursor = hasMore
    ? visiblePosts[visiblePosts.length - 1]?.post_id
    : null;

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-8 sm:px-8">
      <header className="flex items-center justify-between border-b border-forest/10 pb-5">
        <Link href="/" className="text-xl font-bold text-forest">
          TigerOrgs
        </Link>
        <nav className="flex items-center gap-2">
          <Link
            className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
            href="/organizations"
          >
            Organizations
          </Link>
          <Link
            className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
            href="/account"
          >
            Account
          </Link>
        </nav>
      </header>

      <section className="py-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          Campus updates
        </p>
        <h1 className="mt-2 text-3xl font-bold text-forest">Organization feed</h1>
        <p className="mt-2 text-slate-600">
          The latest visible posts from NCF organizations.
        </p>
      </section>

      {visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-14 text-center">
          <h2 className="text-xl font-semibold text-forest">No posts yet</h2>
          <p className="mt-2 text-slate-600">
            Follow an organization and check back for its latest updates.
          </p>
          <Link
            className="mt-5 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
            href="/organizations"
          >
            Browse organizations
          </Link>
        </div>
      ) : (
        <FeedLoadMore initialPosts={visiblePosts} initialCursor={nextCursor} />
      )}
    </main>
  );
}
