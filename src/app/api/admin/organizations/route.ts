import {
  OrganizationStatus,
  Prisma,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

const INVALID_ORGANIZATION_MESSAGE =
  "Enter valid organization details and try again.";

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function positiveInteger(value: unknown) {
  if (
    (typeof value !== "string" && typeof value !== "number") ||
    (typeof value === "string" && !/^\d+$/.test(value))
  ) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Organization creation authorization failed.", error);
    return response("We could not create the organization. Please try again.", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response(INVALID_ORGANIZATION_MESSAGE, 400);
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
    return response(INVALID_ORGANIZATION_MESSAGE, 400);
  }

  try {
    const organization = await prisma.organization.create({
      data: {
        org_name: orgName,
        description,
        contact_email: contactEmail,
        contact_number: contactNumber,
        category_id: categoryId,
        college_id: collegeId,
        status: OrganizationStatus.ACTIVE,
      },
      select: { org_id: true },
    });

    return NextResponse.json(
      {
        message: "Organization added and activated.",
        org_id: organization.org_id,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return response("An organization with that name already exists.", 409);
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return response("Choose a valid category and college.", 400);
    }

    console.error("Organization creation failed.", error);
    return response("We could not create the organization. Please try again.", 503);
  }
}
