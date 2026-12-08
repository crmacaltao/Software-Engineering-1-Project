import {
  OrganizationStatus,
  Prisma,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { deletePostImage } from "@/lib/post-images";
import { deleteOrganizationRecords } from "@/lib/organization-management";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

class OrganizationActionError extends Error {
  constructor(
    readonly statusCode: 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = "OrganizationActionError";
  }
}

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

async function requireOrganizationAdmin() {
  try {
    await requireAdmin();
    return null;
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Organization management authorization failed.", error);
    return response("We could not complete the request. Please try again.", 503);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authResponse = await requireOrganizationAdmin();
  if (authResponse) {
    return authResponse;
  }

  const { id } = await context.params;
  const orgId = parseId(id);
  if (!orgId) {
    return response("Organization not found.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Choose an organization status and try again.", 400);
  }

  const status =
    isRecordValue(body) && typeof body.status === "string"
      ? body.status
      : "";
  if (
    status !== OrganizationStatus.ACTIVE &&
    status !== OrganizationStatus.INACTIVE
  ) {
    return response("Choose a valid organization status.", 400);
  }

  try {
    const updated = await prisma.organization.updateMany({
      where: { org_id: orgId },
      data: { status },
    });
    if (updated.count !== 1) {
      return response("Organization not found.", 404);
    }
    return response(
      status === OrganizationStatus.ACTIVE
        ? "Organization reactivated."
        : "Organization deactivated.",
    );
  } catch (error) {
    console.error("Organization status update failed.", error);
    return response("We could not update the organization. Please try again.", 503);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const authResponse = await requireOrganizationAdmin();
  if (authResponse) {
    return authResponse;
  }

  const { id } = await context.params;
  const orgId = parseId(id);
  if (!orgId) {
    return response("Organization not found.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Type the organization name to confirm deletion.", 400);
  }

  const confirmationName =
    isRecordValue(body) && typeof body.confirmation_name === "string"
      ? body.confirmation_name.trim()
      : "";
  if (!confirmationName || confirmationName.length > 150) {
    return response("Type the organization name to confirm deletion.", 400);
  }

  let imagePaths: string[];
  try {
    imagePaths = await prisma.$transaction(async (transaction) => {
      const organization = await transaction.organization.findUnique({
        where: { org_id: orgId },
        select: { org_name: true },
      });
      if (!organization) {
        throw new OrganizationActionError(404, "Organization not found.");
      }
      if (organization.org_name !== confirmationName) {
        throw new OrganizationActionError(
          409,
          "The organization name did not match. Nothing was deleted.",
        );
      }

      await transaction.organization.update({
        where: { org_id: orgId },
        data: { status: OrganizationStatus.INACTIVE },
      });

      const posts = await transaction.post.findMany({
        where: { org_id: orgId },
        select: { image_path: true },
      });
      return [
        ...new Set(
          posts.flatMap((post) => (post.image_path ? [post.image_path] : [])),
        ),
      ];
    });
  } catch (error) {
    if (error instanceof OrganizationActionError) {
      return response(error.message, error.statusCode);
    }
    console.error("Organization deletion preparation failed.", error);
    return response("We could not delete the organization. Please try again.", 503);
  }

  const imageResults = await Promise.allSettled(
    imagePaths.map((path) => deletePostImage(path)),
  );
  const storageErrors = imageResults.filter(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );
  if (storageErrors.length > 0) {
    console.error(
      "Organization deletion stopped because post images could not be removed.",
      storageErrors.map((result) => result.reason),
    );
    return response(
      "The organization was deactivated, but some post images could not be removed. Retry deletion.",
      503,
    );
  }

  try {
    await prisma.$transaction((transaction) =>
      deleteOrganizationRecords(transaction, orgId),
    );
    return response("Organization and its posts, comments, and access records were deleted.");
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return response("Organization not found.", 404);
    }
    console.error("Organization data deletion failed.", error);
    return response(
      "The organization was deactivated, but its data could not be fully deleted. Retry deletion.",
      503,
    );
  }
}
