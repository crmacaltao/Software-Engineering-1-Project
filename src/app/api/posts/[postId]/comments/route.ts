import { ContentStatus, OrganizationStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  AuthorizationError,
  requireOrgOfficer,
  requireUser,
} from "@/lib/auth";
import { checkText } from "@/lib/contentFilter";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ postId: string }>;
};

const MAX_COMMENT_LENGTH = 2000;
const MAX_VISIBLE_COMMENTS = 100;

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function parseId(value: string) {
  if (!/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function GET(_request: Request, context: RouteContext) {
  const { postId: postIdValue } = await context.params;
  const postId = parseId(postIdValue);
  if (!postId) {
    return response({ message: "Post not found." }, 404);
  }

  try {
    const post = await prisma.post.findFirst({
      where: {
        post_id: postId,
        status: ContentStatus.VISIBLE,
        deleted_at: null,
        organization: { status: OrganizationStatus.ACTIVE },
      },
      select: { org_id: true },
    });

    if (!post) {
      return response({ message: "Post not found." }, 404);
    }

    let viewer: Awaited<ReturnType<typeof requireUser>> | null = null;
    try {
      viewer = await requireUser();
    } catch (error) {
      if (
        !(error instanceof AuthorizationError) ||
        error.statusCode !== 401
      ) {
        throw error;
      }
    }

    let canModerate = false;
    if (viewer !== null) {
      try {
        await requireOrgOfficer(post.org_id);
        canModerate = true;
      } catch (error) {
        if (
          !(error instanceof AuthorizationError) ||
          (error.statusCode !== 401 && error.statusCode !== 403)
        ) {
          throw error;
        }
      }
    }

    const comments = await prisma.comment.findMany({
      where: {
        post_id: postId,
        deleted_at: null,
        OR: [
          { status: ContentStatus.VISIBLE },
          ...(viewer === null
            ? []
            : [{ status: ContentStatus.HIDDEN, user_id: viewer.user_id }]),
          ...(canModerate ? [{ status: ContentStatus.HIDDEN }] : []),
        ],
      },
      orderBy: [{ created_at: "asc" }, { comment_id: "asc" }],
      take: MAX_VISIBLE_COMMENTS,
      select: {
        comment_id: true,
        content: true,
        status: true,
        created_at: true,
        user_id: true,
        user: { select: { first_name: true, last_name: true } },
      },
    });

    return response({
      comments: comments.map((comment) => ({
        comment_id: comment.comment_id,
        content: comment.content,
        status: comment.status,
        created_at: comment.created_at.toISOString(),
        author: comment.user,
        isOwn: comment.user_id === viewer?.user_id,
        canModerate,
      })),
      canComment: viewer !== null,
      viewer: viewer
        ? { first_name: viewer.first_name, last_name: viewer.last_name }
        : null,
    });
  } catch (error) {
    console.error("Could not load post comments.", error);
    return response({ message: "Could not load comments. Please try again." }, 503);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { postId: postIdValue } = await context.params;
  const postId = parseId(postIdValue);
  if (!postId) {
    return response({ message: "Post not found." }, 404);
  }

  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response({ message: error.message }, error.statusCode);
    }
    console.error("Comment authorization failed.", error);
    return response({ message: "Could not submit comment. Please try again." }, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response({ message: "Enter a comment and try again." }, 400);
  }

  const content =
    typeof body === "object" &&
    body !== null &&
    !Array.isArray(body) &&
    "content" in body &&
    typeof body.content === "string"
      ? body.content.trim()
      : "";

  if (!content || content.length > MAX_COMMENT_LENGTH) {
    return response(
      { message: `Comments must be between 1 and ${MAX_COMMENT_LENGTH} characters.` },
      400,
    );
  }

  let matches: string[];
  try {
    matches = await checkText(content);
  } catch (error) {
    console.error("Could not check comment content.", error);
    return response(
      { message: "We could not validate the comment. Please try again." },
      503,
    );
  }
  if (matches.length > 0) {
    return response(
      {
        message:
          "This comment contains words that cannot be used. Please revise it before saving.",
      },
      400,
    );
  }

  try {
    const post = await prisma.post.findFirst({
      where: {
        post_id: postId,
        status: ContentStatus.VISIBLE,
        deleted_at: null,
        organization: { status: OrganizationStatus.ACTIVE },
      },
      select: { post_id: true, org_id: true },
    });

    if (!post) {
      return response({ message: "Post not found." }, 404);
    }

    let canModerate = false;
    try {
      await requireOrgOfficer(post.org_id);
      canModerate = true;
    } catch (error) {
      if (
        !(error instanceof AuthorizationError) ||
        (error.statusCode !== 401 && error.statusCode !== 403)
      ) {
        throw error;
      }
    }

    const comment = await prisma.comment.create({
      data: {
        post_id: postId,
        user_id: user.user_id,
        content,
        status: ContentStatus.VISIBLE,
      },
      select: {
        comment_id: true,
        content: true,
        status: true,
        created_at: true,
        user: { select: { first_name: true, last_name: true } },
      },
    });

    return response(
      {
        comment: {
          comment_id: comment.comment_id,
          content: comment.content,
          status: comment.status,
          created_at: comment.created_at.toISOString(),
          author: comment.user,
          isOwn: true,
          canModerate,
        },
      },
      201,
    );
  } catch (error) {
    console.error("Comment submission failed.", error);
    return response({ message: "Could not submit comment. Please try again." }, 503);
  }
}
