import { ContentStatus, OrganizationStatus } from "@prisma/client";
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
  params: Promise<{ id: string }>;
};

const INVALID_POST_MESSAGE =
  "Enter post text and a post type, and use a JPG, PNG, or WebP image up to 2 MB.";

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function parseOrganizationId(value: string) {
  if (!/^\d+$/.test(value)) {
    return null;
  }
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

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const orgId = parseOrganizationId(id);
  if (!orgId) {
    return response("Organization not found.", 404);
  }

  let officer;
  try {
    officer = await requireOrgOfficer(orgId);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }

    console.error("Post creation authorization failed.", error);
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
  try {
    if (image) {
      uploadedPath = (await uploadPostImage(image, orgId)).pathname;
    }

    const post = await prisma.$transaction(async (transaction) => {
      const organization = await transaction.organization.findFirst({
        where: { org_id: orgId, status: OrganizationStatus.ACTIVE },
        select: { org_id: true },
      });
      if (!organization) {
        throw new Error("ORGANIZATION_UNAVAILABLE");
      }

      return transaction.post.create({
        data: {
          org_id: orgId,
          author_id: officer.user_id,
          content,
          post_type: postType,
          image_path: uploadedPath,
          status: ContentStatus.VISIBLE,
        },
        select: { post_id: true },
      });
    });

    return NextResponse.json(
      { message: "Post published.", post_id: post.post_id },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (uploadedPath) {
      try {
        await deletePostImage(uploadedPath);
      } catch (cleanupError) {
        console.error("Could not clean up an unused post image.", cleanupError);
      }
    }

    if (
      error instanceof Error &&
      error.message === "ORGANIZATION_UNAVAILABLE"
    ) {
      return response("This organization is not available for posting.", 404);
    }

    if (error instanceof Error && error.message === "IMAGE_TOO_LARGE") {
      return response("Images must be 2 MB or smaller.", 413);
    }
    if (error instanceof Error && error.message === "INVALID_IMAGE_TYPE") {
      return response("Upload a valid JPG, PNG, or WebP image.", 400);
    }

    console.error("Post creation failed.", error);
    return response("We could not publish the post. Please try again.", 503);
  }
}
