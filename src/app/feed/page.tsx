import Link from "next/link";
import { ContentStatus } from "@prisma/client";
import AssetImage from "@/components/asset-image";
import type { FeedPost } from "@/components/post-card";
import { requirePageUser } from "@/lib/auth/require-page-user";
import { getPostImageUrl } from "@/lib/post-images";
import { publicOrganizationWhere } from "@/lib/organization-management";
import { prisma } from "@/lib/prisma";
import { UI_ASSETS } from "@/lib/ui-assets";
import FeedLoadMore from "./feed-load-more";

const FEED_PAGE_SIZE = 10;

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  await requirePageUser("/feed");

  const posts = await prisma.post.findMany({
    where: {
      status: ContentStatus.VISIBLE,
      deleted_at: null,
      organization: publicOrganizationWhere(),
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
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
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
        <div className="rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-10 text-center sm:py-14">
          <AssetImage
            alt=""
            className="mx-auto mb-4 h-32 w-40"
            filename={UI_ASSETS.emptyFeed}
          />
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
