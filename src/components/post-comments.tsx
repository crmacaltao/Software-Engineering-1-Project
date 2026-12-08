"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import ReportButton from "./report-button";
import AssetImage from "./asset-image";
import { UI_ASSETS } from "@/lib/ui-assets";
import { useToast } from "./toast-provider";

type CommentStatus = "VISIBLE" | "HIDDEN";

type PostComment = {
  comment_id: number | string;
  content: string;
  status: CommentStatus;
  created_at: string;
  author: { first_name: string; last_name: string };
  isOwn: boolean;
  canModerate: boolean;
};

type CommentsResponse = {
  comments: PostComment[];
  canComment: boolean;
  viewer: { first_name: string; last_name: string } | null;
};

export default function PostComments({ postId }: { postId: number }) {
  const showToast = useToast();
  const [comments, setComments] = useState<PostComment[]>([]);
  const [canComment, setCanComment] = useState(false);
  const [viewer, setViewer] = useState<CommentsResponse["viewer"]>(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingCommentIds, setPendingCommentIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const loadComments = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        cache: "no-store",
        signal,
      });
      if (!response.ok) {
        setMessage("Could not load comments. Please try again.");
        return;
      }

      const result = (await response.json()) as CommentsResponse;
      setComments(result.comments);
      setCanComment(result.canComment);
      setViewer(result.viewer);
      setMessage("");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      setMessage("Could not load comments. Please try again.");
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [postId]);

  useEffect(() => {
    const controller = new AbortController();
    void loadComments(controller.signal);
    return () => controller.abort();
  }, [loadComments]);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedContent = content.trim();
    if (!trimmedContent || submitting || !viewer) {
      return;
    }

    const temporaryId = `temp-${Date.now()}`;
    const optimisticComment: PostComment = {
      comment_id: temporaryId,
      content: trimmedContent,
      status: "VISIBLE",
      created_at: new Date().toISOString(),
      author: viewer,
      isOwn: true,
      canModerate: false,
    };

    setComments((current) => [...current, optimisticComment]);
    setContent("");
    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmedContent }),
      });
      const result = (await response.json()) as {
        message?: string;
        comment?: PostComment;
      };

      if (!response.ok || !result.comment) {
        setComments((current) =>
          current.filter((comment) => comment.comment_id !== temporaryId),
        );
        setContent(trimmedContent);
        setMessage(result.message ?? "Could not submit comment.");
        return;
      }

      setComments((current) =>
        current.map((comment) =>
          comment.comment_id === temporaryId ? result.comment! : comment,
        ),
      );
      showToast("Comment posted.");
    } catch {
      setComments((current) =>
        current.filter((comment) => comment.comment_id !== temporaryId),
      );
      setContent(trimmedContent);
      setMessage("Could not submit comment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateComment(comment: PostComment, action: "hide" | "delete") {
    const commentId = String(comment.comment_id);
    if (commentId.startsWith("temp-")) {
      return;
    }

    const originalComments = comments;
    setPendingCommentIds((current) => [...current, commentId]);
    setMessage("");
    if (action === "hide") {
      setComments((current) =>
        current.map((item) =>
          item.comment_id === comment.comment_id
            ? { ...item, status: "HIDDEN" }
            : item,
        ),
      );
    } else {
      setComments((current) =>
        current.filter((item) => item.comment_id !== comment.comment_id),
      );
    }

    try {
      const response = await fetch(
        `/api/posts/${postId}/comments/${commentId}`,
        action === "hide"
          ? {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "hide" }),
            }
          : { method: "DELETE" },
      );
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        setComments(originalComments);
        const errorMessage = result.message ?? "Could not update comment.";
        setMessage(errorMessage);
        showToast(errorMessage, "error");
        return;
      }

      setMessage(result.message ?? "");
      showToast(action === "hide" ? "Comment hidden." : "Comment removed.");
    } catch {
      setComments(originalComments);
      setMessage("Could not update comment. Please try again.");
    } finally {
      setPendingCommentIds((current) =>
        current.filter((id) => id !== commentId),
      );
    }
  }

  return (
    <section className="mt-4 border-t border-slate-100 pt-4">
      <h3 className="text-sm font-semibold text-forest">
        Comments{!loading && ` (${comments.length})`}
      </h3>

      {loading ? (
        <p className="mt-3 animate-pulse text-sm text-slate-500">
          Loading comments…
        </p>
      ) : comments.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No comments yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {comments.map((comment) => {
            const commentId = String(comment.comment_id);
            const pending = pendingCommentIds.includes(commentId);

            return (
              <li
                className={`rounded-lg p-3 ${
                  comment.status === "HIDDEN"
                    ? "border border-dashed border-amber-300 bg-amber-50/60"
                    : "bg-[#f7f8f5]"
                }`}
                key={comment.comment_id}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <AssetImage
                        alt={`${comment.author.first_name} ${comment.author.last_name}`}
                        className="h-8 w-8 shrink-0 rounded-full"
                        fallback="avatar"
                        filename={UI_ASSETS.defaultAvatar}
                        initials={`${comment.author.first_name[0] ?? ""}${comment.author.last_name[0] ?? ""}`}
                      />
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          {comment.author.first_name} {comment.author.last_name}
                          {comment.status === "HIDDEN" && (
                            <span className="ml-2 font-normal text-amber-800">
                              Hidden from others
                            </span>
                          )}
                        </p>
                        <time
                          className="mt-0.5 block text-[11px] text-slate-500"
                          dateTime={comment.created_at}
                        >
                          {new Date(comment.created_at).toLocaleString()}
                        </time>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {comment.status === "VISIBLE" &&
                      !commentId.startsWith("temp-") && (
                        <ReportButton
                          commentId={Number(comment.comment_id)}
                        />
                      )}
                    {(comment.isOwn || comment.canModerate) && (
                      <div className="flex gap-2">
                        {comment.canModerate &&
                          comment.status === "VISIBLE" && (
                            <button
                              className="text-xs font-semibold text-amber-800 hover:underline disabled:opacity-50"
                              disabled={pending}
                              onClick={() => updateComment(comment, "hide")}
                              type="button"
                            >
                              Hide
                            </button>
                          )}
                        <button
                          className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-50"
                          disabled={pending}
                          onClick={() => updateComment(comment, "delete")}
                          type="button"
                        >
                          {pending ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                  {comment.content}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {canComment ? (
        <form className="mt-4" onSubmit={submitComment}>
          <label className="sr-only" htmlFor={`comment-${postId}`}>
            Write a comment
          </label>
          <textarea
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
            id={`comment-${postId}`}
            maxLength={2000}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write a comment…"
            required
            rows={2}
            value={content}
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {content.trim().length}/2000
            </p>
            <button
              className="rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest/90 disabled:opacity-60"
              disabled={submitting || !content.trim()}
              type="submit"
            >
              {submitting ? "Posting…" : "Comment"}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-4 text-sm text-slate-600">
          <Link className="font-semibold text-forest underline" href="/login">
            Sign in
          </Link>{" "}
          to leave a comment.
        </p>
      )}

      <p className="mt-2 min-h-5 text-xs text-red-700" aria-live="polite">
        {message}
      </p>
    </section>
  );
}
