import {
  AccessRequestStatus,
  OrganizationStatus,
  Prisma,
  UserRole,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { AccessRuleError, assertCanSubmitAccessRequest } from "@/lib/accessRules";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

const INVALID_REQUEST_MESSAGE =
  "Enter a position and justification, then try again.";

class AccessSubmissionError extends Error {
  constructor(
    readonly statusCode: 404,
    message: string,
  ) {
    super(message);
    this.name = "AccessSubmissionError";
  }
}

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
  let user;

  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }

    console.error("Access request authorization failed.", error);
    return response("We could not complete the request. Please try again.", 503);
  }

  if (user.role !== UserRole.STUDENT) {
    return response("Only students can submit organization access requests.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response(INVALID_REQUEST_MESSAGE, 400);
  }

  const orgId = isRecordValue(body)
    ? positiveInteger(body.org_id)
    : null;
  const position =
    isRecordValue(body) && typeof body.position === "string"
      ? body.position.trim()
      : "";
  const justification =
    isRecordValue(body) && typeof body.justification === "string"
      ? body.justification.trim()
      : "";

  if (
    !orgId ||
    position.length < 2 ||
    position.length > 120 ||
    justification.length < 10 ||
    justification.length > 3000
  ) {
    return response(INVALID_REQUEST_MESSAGE, 400);
  }

  try {
    const accessRequest = await prisma.$transaction(
      async (transaction) => {
        const organization = await transaction.organization.findUnique({
          where: { org_id: orgId },
          select: { status: true },
        });

        if (
          !organization ||
          organization.status === OrganizationStatus.INACTIVE
        ) {
          throw new AccessSubmissionError(
            404,
            "That organization is not currently accepting access requests.",
          );
        }

        await assertCanSubmitAccessRequest(
          transaction,
          user.user_id,
          orgId,
        );

        return transaction.accessRequest.create({
          data: {
            user_id: user.user_id,
            org_id: orgId,
            position,
            justification,
            status: AccessRequestStatus.PENDING,
          },
          select: { request_id: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    return NextResponse.json(
      {
        message: "Your request was submitted for OSA review.",
        request_id: accessRequest.request_id,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof AccessRuleError) {
      return response(error.message, 409);
    }

    if (error instanceof AccessSubmissionError) {
      return response(error.message, error.statusCode);
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return response(
        "Your request could not be processed due to another recent submission. Please try again.",
        409,
      );
    }

    console.error("Access request submission failed.", error);
    return response("We could not submit your request. Please try again.", 503);
  }
}
