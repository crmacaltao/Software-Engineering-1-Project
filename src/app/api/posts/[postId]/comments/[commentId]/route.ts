import { ContentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  AuthorizationError,
  requireOrgOfficer,
  requireUser,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ postId: string; commentId: string }>;
};

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function parseId(value: string) {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { postId: postIdValue, commentId: commentIdValue } =
    await context.params;
  const postId = parseId(postIdValue);
  const commentId = parseId(commentIdValue);

  if (!postId || !commentId) {
    return response("Comment not found.", 404);
  }

  try {
    await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Comment moderation authorization failed.", error);
    return response("Could not moderate comment. Please try again.", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Choose a valid moderation action.", 400);
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    !("action" in body) ||
    body.action !== "hide"
  ) {
    return response("Choose a valid moderation action.", 400);
  }

  try {
    const comment = await prisma.comment.findFirst({
      where: {
        comment_id: commentId,
        post_id: postId,
        deleted_at: null,
        status: ContentStatus.VISIBLE,
        post: { deleted_at: null },
      },
      select: {
        comment_id: true,
        post: { select: { org_id: true } },
      },
    });

    if (!comment) {
      return response("Comment not found.", 404);
    }

    await requireOrgOfficer(comment.post.org_id);

    const hidden = await prisma.comment.updateMany({
      where: {
        comment_id: comment.comment_id,
        post_id: postId,
        status: ContentStatus.VISIBLE,
        deleted_at: null,
      },
      data: { status: ContentStatus.HIDDEN },
    });

    if (hidden.count !== 1) {
      return response("Comment is no longer available to hide.", 409);
    }

    return response("Comment hidden.");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Comment moderation failed.", error);
    return response("Could not moderate comment. Please try again.", 503);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { postId: postIdValue, commentId: commentIdValue } =
    await context.params;
  const postId = parseId(postIdValue);
  const commentId = parseId(commentIdValue);

  if (!postId || !commentId) {
    return response("Comment not found.", 404);
  }

  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Comment deletion authorization failed.", error);
    return response("Could not delete comment. Please try again.", 503);
  }

  try {
    const comment = await prisma.comment.findFirst({
      where: {
        comment_id: commentId,
        post_id: postId,
        deleted_at: null,
        status: { not: ContentStatus.REMOVED },
      },
      select: {
        comment_id: true,
        user_id: true,
        post: { select: { org_id: true } },
      },
    });

    if (!comment) {
      return response("Comment not found.", 404);
    }

    if (comment.user_id !== user.user_id) {
      await requireOrgOfficer(comment.post.org_id);
    }

    const removed = await prisma.comment.updateMany({
      where: {
        comment_id: comment.comment_id,
        post_id: postId,
        deleted_at: null,
        status: { not: ContentStatus.REMOVED },
        ...(comment.user_id === user.user_id ? { user_id: user.user_id } : {}),
      },
      data: {
        status: ContentStatus.REMOVED,
        deleted_at: new Date(),
      },
    });

    if (removed.count !== 1) {
      return response("Comment is no longer available to delete.", 409);
    }

    return response("Comment deleted.");
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Comment deletion failed.", error);
    return response("Could not delete comment. Please try again.", 503);
  }
}
