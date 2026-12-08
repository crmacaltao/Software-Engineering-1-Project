"use client";

import { useState } from "react";
import PostCard, { type FeedPost } from "@/components/post-card";
import { useToast } from "@/components/toast-provider";

export default function FeedLoadMore({
  initialPosts,
  initialCursor,
}: {
  initialPosts: FeedPost[];
  initialCursor: number | null;
}) {
  const showToast = useToast();
  const [posts, setPosts] = useState(initialPosts);
  const [cursor, setCursor] = useState(initialCursor);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function loadMore() {
    if (!cursor || loading) {
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const response = await fetch(`/api/feed?cursor=${cursor}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        setMessage("Could not load more posts. Please try again.");
        showToast("Could not load more posts. Please try again.", "error");
        return;
      }

      const result = (await response.json()) as {
        posts: FeedPost[];
        nextCursor: number | null;
      };
      setPosts((current) => [...current, ...result.posts]);
      setCursor(result.nextCursor);
    } catch {
      setMessage("Could not load more posts. Please try again.");
      showToast("Could not load more posts. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        {posts.map((post) => (
          <PostCard key={post.post_id} post={post} />
        ))}
      </div>
      {cursor && (
        <div className="mt-6 text-center">
          <button
            className="rounded-lg border border-forest/20 bg-white px-5 py-3 font-semibold text-forest hover:bg-forest/5 disabled:opacity-60"
            disabled={loading}
            onClick={loadMore}
            type="button"
          >
            {loading ? "Loading…" : "Load more"}
          </button>
          <p className="mt-2 text-sm text-slate-600" aria-live="polite">
            {message}
          </p>
        </div>
      )}
    </>
  );
}
