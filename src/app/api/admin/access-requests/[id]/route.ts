import {
  AccessRequestStatus,
  OrganizationStatus,
} from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

class ReviewError extends Error {
  constructor(
    readonly statusCode: 404 | 409,
    message: string,
  ) {
    super(message);
    this.name = "ReviewError";
  }
}

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request, context: RouteContext) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }

    console.error("Access request review authorization failed.", error);
    return response("We could not complete the request. Please try again.", 503);
  }

  const { id } = await context.params;
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return response("This request is not available.", 404);
  }
  const requestId = Number(id);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Choose approve or reject and try again.", 400);
  }

  const decision =
    isRecordValue(body) && typeof body.decision === "string"
      ? body.decision
      : "";
  const remarks =
    isRecordValue(body) && typeof body.remarks === "string"
      ? body.remarks.trim()
      : "";

  if (
    (decision !== "APPROVED" && decision !== "REJECTED") ||
    remarks.length > 2000 ||
    (decision === "REJECTED" && !remarks)
  ) {
    return response(
      "Choose a valid decision and provide remarks when rejecting.",
      400,
    );
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const accessRequest = await transaction.accessRequest.findUnique({
        where: { request_id: requestId },
      });

      if (!accessRequest) {
        throw new ReviewError(404, "This request is not available.");
      }

      if (accessRequest.status !== AccessRequestStatus.PENDING) {
        throw new ReviewError(409, "This request has already been reviewed.");
      }

      const nextStatus =
        decision === "APPROVED"
          ? AccessRequestStatus.APPROVED
          : AccessRequestStatus.REJECTED;
      const reviewedAt = new Date();
      const updated = await transaction.accessRequest.updateMany({
        where: {
          request_id: requestId,
          status: AccessRequestStatus.PENDING,
        },
        data: {
          status: nextStatus,
          reviewed_by: admin.user_id,
          reviewed_at: reviewedAt,
          remarks: remarks || null,
        },
      });

      if (updated.count !== 1) {
        throw new ReviewError(409, "This request has already been reviewed.");
      }

      if (decision === "APPROVED") {
        await transaction.orgAccess.upsert({
          where: {
            user_id_org_id: {
              user_id: accessRequest.user_id,
              org_id: accessRequest.org_id,
            },
          },
          create: {
            user_id: accessRequest.user_id,
            org_id: accessRequest.org_id,
            request_id: accessRequest.request_id,
            position: accessRequest.position,
            status: "APPROVED",
            granted_at: reviewedAt,
          },
          update: {
            request_id: accessRequest.request_id,
            position: accessRequest.position,
            status: "APPROVED",
            granted_at: reviewedAt,
          },
        });

        await transaction.organization.updateMany({
          where: {
            org_id: accessRequest.org_id,
            status: OrganizationStatus.PENDING,
          },
          data: { status: OrganizationStatus.ACTIVE },
        });
      }
    });

    return response(
      decision === "APPROVED"
        ? "Request approved. The student now has organization access."
        : "Request rejected.",
    );
  } catch (error) {
    if (error instanceof ReviewError) {
      return response(error.message, error.statusCode);
    }

    console.error("Access request review failed.", error);
    return response("We could not review this request. Please try again.", 503);
  }
}
