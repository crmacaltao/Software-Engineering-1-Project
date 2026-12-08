import { OrganizationStatus, Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireOrgOfficer } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

const INVALID_PROFILE_MESSAGE =
  "Unable to save the profile. Please review the details and try again.";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function positiveInteger(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }
  if (typeof value === "string" && !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function profileResponse(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const orgId = positiveInteger(id);
  if (!orgId) {
    return profileResponse(INVALID_PROFILE_MESSAGE, 400);
  }

  try {
    await requireOrgOfficer(orgId);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return profileResponse(error.message, error.statusCode);
    }

    console.error("Organization profile authorization failed.", error);
    return profileResponse(
      "We could not complete the request. Please try again later.",
      503,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return profileResponse(INVALID_PROFILE_MESSAGE, 400);
  }

  const orgName =
    isRecordValue(body) && typeof body.org_name === "string"
      ? body.org_name.trim()
      : "";
  const description =
    isRecordValue(body) && typeof body.description === "string"
      ? body.description.trim()
      : "";
  const contactEmail =
    isRecordValue(body) && typeof body.contact_email === "string"
      ? body.contact_email.trim().toLowerCase()
      : "";
  const contactNumber =
    isRecordValue(body) && typeof body.contact_number === "string"
      ? body.contact_number.trim()
      : "";
  const categoryId = isRecordValue(body)
    ? positiveInteger(body.category_id)
    : null;
  const collegeId = isRecordValue(body)
    ? positiveInteger(body.college_id)
    : null;

  if (
    orgName.length < 2 ||
    orgName.length > 150 ||
    !description ||
    description.length > 5000 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) ||
    contactEmail.length > 254 ||
    !contactNumber ||
    contactNumber.length > 40 ||
    !categoryId ||
    !collegeId
  ) {
    return profileResponse(INVALID_PROFILE_MESSAGE, 400);
  }

  try {
    const updated = await prisma.organization.updateMany({
      where: { org_id: orgId, status: OrganizationStatus.ACTIVE },
      data: {
        org_name: orgName,
        description,
        contact_email: contactEmail,
        contact_number: contactNumber,
        category_id: categoryId,
        college_id: collegeId,
      },
    });
    if (updated.count !== 1) {
      return profileResponse(
        "This organization is inactive and its profile cannot be edited.",
        409,
      );
    }

    return profileResponse("Organization profile updated.");
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === "P2002" || error.code === "P2003")
    ) {
      return profileResponse(INVALID_PROFILE_MESSAGE, 400);
    }

    console.error("Organization profile update failed.", error);
    return profileResponse(
      "We could not complete the request. Please try again later.",
      503,
    );
  }
}
