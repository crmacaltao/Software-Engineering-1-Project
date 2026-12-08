import Link from "next/link";
import PostComments from "./post-comments";
import DeletePostButton from "./delete-post-button";
import ReportButton from "./report-button";

export type FeedPost = {
  post_id: number;
  org_id: number;
  content: string;
  post_type: string;
  image_url: string | null;
  created_at: Date | string;
  organization: { org_name: string };
  author: { first_name: string; last_name: string };
};

export default function PostCard({
  post,
  canManage = false,
}: {
  post: FeedPost;
  canManage?: boolean;
}) {
  const createdAt = new Date(post.created_at);

  return (
    <article className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            className="font-bold text-forest hover:underline"
            href={`/organizations/${post.org_id}`}
          >
            {post.organization.org_name}
          </Link>
          <p className="mt-1 text-xs text-slate-500">
            {post.author.first_name} {post.author.last_name}
            {" · "}
            <time dateTime={createdAt.toISOString()}>
              {createdAt.toLocaleDateString()}
            </time>
          </p>
        </div>
        <span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold text-forest">
          {post.post_type}
        </span>
      </header>

      <p className="mt-4 whitespace-pre-wrap leading-7 text-slate-800">
        {post.content}
      </p>

      {post.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt={`Image shared by ${post.organization.org_name}`}
          className="mt-4 max-h-[34rem] w-full rounded-xl border border-slate-100 object-contain"
          loading="lazy"
          src={post.image_url}
        />
      )}

      {canManage && (
        <footer className="mt-4 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <Link
            className="rounded-lg border border-forest/20 px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
            href={`/organizations/${post.org_id}/posts/${post.post_id}/edit`}
          >
            Edit post
          </Link>
          <DeletePostButton
            orgId={post.org_id}
            postId={post.post_id}
          />
        </footer>
      )}

      <div className="mt-4 border-t border-slate-100 pt-3">
        <ReportButton postId={post.post_id} />
      </div>
      <PostComments postId={post.post_id} />
    </article>
  );
}
