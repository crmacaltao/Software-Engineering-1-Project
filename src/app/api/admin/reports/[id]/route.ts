import { ContentStatus, ReportStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { isExactlyOneTarget } from "@/lib/reportReasons";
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

    console.error("Report review authorization failed.", error);
    return response("We could not review this report. Please try again.", 503);
  }

  const { id } = await context.params;
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) {
    return response("This report is not available.", 404);
  }
  const reportId = Number(id);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Choose an action and try again.", 400);
  }

  const action =
    isRecordValue(body) && typeof body.action === "string" ? body.action : "";
  if (
    action !== "HIDE" &&
    action !== "REMOVE" &&
    action !== "DISMISS"
  ) {
    return response("Choose a valid report action.", 400);
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const report = await transaction.report.findUnique({
        where: { report_id: reportId },
        select: {
          report_id: true,
          post_id: true,
          comment_id: true,
          status: true,
        },
      });

      if (!report) {
        throw new ReviewError(404, "This report is not available.");
      }
      if (report.status !== ReportStatus.PENDING) {
        throw new ReviewError(409, "This report has already been reviewed.");
      }
      if (!isExactlyOneTarget(report.post_id, report.comment_id)) {
        throw new ReviewError(409, "This report has an invalid target.");
      }

      const reviewedAt = new Date();
      const updated = await transaction.report.updateMany({
        where: {
          report_id: reportId,
          status: ReportStatus.PENDING,
        },
        data: {
          status:
            action === "DISMISS"
              ? ReportStatus.DISMISSED
              : ReportStatus.RESOLVED,
          reviewed_by: admin.user_id,
          reviewed_at: reviewedAt,
        },
      });
      if (updated.count !== 1) {
        throw new ReviewError(409, "This report has already been reviewed.");
      }

      if (action === "DISMISS") {
        return;
      }

      const nextStatus =
        action === "HIDE" ? ContentStatus.HIDDEN : ContentStatus.REMOVED;
      const deletedAt = action === "REMOVE" ? reviewedAt : undefined;

      if (report.post_id !== null) {
        const changed = await transaction.post.updateMany({
          where: {
            post_id: report.post_id,
            ...(action === "HIDE"
              ? { status: ContentStatus.VISIBLE, deleted_at: null }
              : { status: { not: ContentStatus.REMOVED }, deleted_at: null }),
          },
          data: {
            status: nextStatus,
            ...(deletedAt ? { deleted_at: deletedAt } : {}),
          },
        });

        if (changed.count === 0) {
          const current = await transaction.post.findUnique({
            where: { post_id: report.post_id },
            select: { status: true },
          });
          if (
            !current ||
            (action === "HIDE" && current.status === ContentStatus.VISIBLE) ||
            (action === "REMOVE" && current.status !== ContentStatus.REMOVED)
          ) {
            throw new ReviewError(409, "The reported content is unavailable.");
          }
        }
      } else if (report.comment_id !== null) {
        const commentId = report.comment_id;
        const changed = await transaction.comment.updateMany({
          where: {
            comment_id: commentId,
            ...(action === "HIDE"
              ? { status: ContentStatus.VISIBLE, deleted_at: null }
              : { status: { not: ContentStatus.REMOVED }, deleted_at: null }),
          },
          data: {
            status: nextStatus,
            ...(deletedAt ? { deleted_at: deletedAt } : {}),
          },
        });

        if (changed.count === 0) {
          const current = await transaction.comment.findUnique({
            where: { comment_id: commentId },
            select: { status: true },
          });
          if (
            !current ||
            (action === "HIDE" && current.status === ContentStatus.VISIBLE) ||
            (action === "REMOVE" && current.status !== ContentStatus.REMOVED)
          ) {
            throw new ReviewError(409, "The reported content is unavailable.");
          }
        }
      } else {
        throw new ReviewError(409, "This report has an invalid target.");
      }
    });

    return response(
      action === "DISMISS"
        ? "Report dismissed. The content was not changed."
        : action === "HIDE"
          ? "Content hidden and report resolved."
          : "Content removed and report resolved.",
    );
  } catch (error) {
    if (error instanceof ReviewError) {
      return response(error.message, error.statusCode);
    }

    console.error("Report review failed.", error);
    return response("We could not review this report. Please try again.", 503);
  }
}
