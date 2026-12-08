import { ContentStatus, OrganizationStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireOrgOfficer } from "@/lib/auth";
import {
  deletePostImage,
  isPostImage,
  MAX_POST_IMAGE_BYTES,
  uploadPostImage,
} from "@/lib/post-images";
import { checkText } from "@/lib/contentFilter";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string; postId: string }>;
};

const INVALID_POST_MESSAGE =
  "Enter post text and a post type, and use a JPG, PNG, or WebP image up to 2 MB.";

class PostNotFoundError extends Error {}

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function parseId(value: string) {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function validateContent(content: string, postType: string) {
  return (
    content.length > 0 &&
    content.length <= 10000 &&
    postType.length > 0 &&
    postType.length <= 80
  );
}

export async function PUT(request: Request, context: RouteContext) {
  const { id, postId: postIdValue } = await context.params;
  const orgId = parseId(id);
  const postId = parseId(postIdValue);
  if (!orgId || !postId) {
    return response("Post not found.", 404);
  }

  try {
    await requireOrgOfficer(orgId);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Post edit authorization failed.", error);
    return response("We could not complete the request. Please try again.", 503);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_POST_IMAGE_BYTES + 64 * 1024
  ) {
    return response(INVALID_POST_MESSAGE, 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return response(INVALID_POST_MESSAGE, 400);
  }

  const content = String(formData.get("content") ?? "").trim();
  const postType = String(formData.get("post_type") ?? "").trim();
  const imageValue = formData.get("image");
  const removeImage = formData.get("remove_image") === "true";

  if (!validateContent(content, postType)) {
    return response(INVALID_POST_MESSAGE, 400);
  }

  let matches: string[];
  try {
    matches = [
      ...new Set([
        ...(await checkText(content)),
        ...(await checkText(postType)),
      ]),
    ];
  } catch (error) {
    console.error("Could not check post content.", error);
    return response("We could not validate the post. Please try again.", 503);
  }
  if (matches.length > 0) {
    return response(
      "This text contains words that cannot be used. Please revise it before saving.",
      400,
    );
  }

  if (
    imageValue !== null &&
    typeof imageValue === "string" &&
    imageValue.length > 0
  ) {
    return response(INVALID_POST_MESSAGE, 400);
  }

  const image = isPostImage(imageValue) ? imageValue : null;
  if (image && image.size > MAX_POST_IMAGE_BYTES) {
    return response("Images must be 2 MB or smaller.", 413);
  }

  let uploadedPath: string | null = null;
  let oldPathToDelete: string | null = null;

  try {
    if (image) {
      uploadedPath = (await uploadPostImage(image, orgId)).pathname;
    }

    await prisma.$transaction(async (transaction) => {
      const currentPost = await transaction.post.findFirst({
        where: {
          post_id: postId,
          org_id: orgId,
          deleted_at: null,
          status: { not: ContentStatus.REMOVED },
          organization: { status: OrganizationStatus.ACTIVE },
        },
        select: { image_path: true },
      });

      if (!currentPost) {
        throw new PostNotFoundError();
      }

      const imagePath = uploadedPath ?? (removeImage ? null : currentPost.image_path);
      oldPathToDelete =
        currentPost.image_path && currentPost.image_path !== imagePath
          ? currentPost.image_path
          : null;

      return transaction.post.update({
        where: { post_id: postId },
        data: {
          content,
          post_type: postType,
          image_path: imagePath,
        },
        select: { post_id: true },
      });
    });

    if (oldPathToDelete) {
      try {
        await deletePostImage(oldPathToDelete);
      } catch (error) {
        console.error("Could not delete the replaced post image.", error);
      }
    }

    return response("Post updated.");
  } catch (error) {
    if (uploadedPath) {
      try {
        await deletePostImage(uploadedPath);
      } catch (cleanupError) {
        console.error("Could not clean up an unused post image.", cleanupError);
      }
    }

    if (error instanceof PostNotFoundError) {
      return response("Post not found.", 404);
    }
    if (error instanceof Error && error.message === "IMAGE_TOO_LARGE") {
      return response("Images must be 2 MB or smaller.", 413);
    }
    if (error instanceof Error && error.message === "INVALID_IMAGE_TYPE") {
      return response("Upload a valid JPG, PNG, or WebP image.", 400);
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return response("Post not found.", 404);
    }

    console.error("Post update failed.", error);
    return response("We could not update the post. Please try again.", 503);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id, postId: postIdValue } = await context.params;
  const orgId = parseId(id);
  const postId = parseId(postIdValue);
  if (!orgId || !postId) {
    return response("Post not found.", 404);
  }

  try {
    await requireOrgOfficer(orgId);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Post deletion authorization failed.", error);
    return response("We could not complete the request. Please try again.", 503);
  }

  try {
    const deleted = await prisma.post.updateMany({
      where: {
        post_id: postId,
        org_id: orgId,
        deleted_at: null,
        status: { not: ContentStatus.REMOVED },
      },
      data: {
        status: ContentStatus.REMOVED,
        deleted_at: new Date(),
      },
    });

    if (deleted.count !== 1) {
      return response("Post not found.", 404);
    }

    return response("Post removed.");
  } catch (error) {
    console.error("Post deletion failed.", error);
    return response("We could not remove the post. Please try again.", 503);
  }
}
