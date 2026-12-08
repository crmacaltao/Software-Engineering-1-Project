import { ContentStatus, ReportStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { isExactlyOneTarget, isReportReason } from "@/lib/reportReasons";
import { publicOrganizationWhere } from "@/lib/organization-management";
import { prisma } from "@/lib/prisma";

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function parseTargetId(value: unknown): number | null | undefined {
  if (value === undefined || value === null) {
    return null;
  }

  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
    ? value
    : undefined;
}

export async function POST(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }

    console.error("Report authorization failed.", error);
    return response("We could not submit the report. Please try again.", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Enter a reason and try again.", 400);
  }

  if (!isRecordValue(body)) {
    return response("Enter a reason and try again.", 400);
  }

  const postId = parseTargetId(body.post_id);
  const commentId = parseTargetId(body.comment_id);
  const reason = body.reason;
  const note =
    typeof body.note === "string"
      ? body.note.trim()
      : body.note === undefined
        ? ""
        : null;

  if (
    postId === undefined ||
    commentId === undefined ||
    !isExactlyOneTarget(postId, commentId) ||
    !isReportReason(reason) ||
    note === null ||
    note.length > 1000
  ) {
    return response(
      "Choose one item to report, select a reason, and keep the note under 1000 characters.",
      400,
    );
  }

  try {
    let targetExists;
    if (postId !== null) {
      targetExists = await prisma.post.findFirst({
        where: {
          post_id: postId,
          status: ContentStatus.VISIBLE,
          deleted_at: null,
          organization: publicOrganizationWhere(),
        },
        select: { post_id: true },
      });
    } else if (commentId !== null) {
      targetExists = await prisma.comment.findFirst({
        where: {
          comment_id: commentId,
          status: ContentStatus.VISIBLE,
          deleted_at: null,
          post: {
            status: ContentStatus.VISIBLE,
            deleted_at: null,
            organization: publicOrganizationWhere(),
          },
        },
        select: { comment_id: true },
      });
    } else {
      return response("Choose one item to report and try again.", 400);
    }

    if (!targetExists) {
      return response("This content is not available to report.", 404);
    }

    await prisma.report.create({
      data: {
        reporter_id: user.user_id,
        post_id: postId,
        comment_id: commentId,
        reason,
        note: note || null,
        status: ReportStatus.PENDING,
      },
    });

    return response("Your report has been sent to OSA for review.", 201);
  } catch (error) {
    console.error("Report submission failed.", error);
    return response("We could not submit the report. Please try again.", 503);
  }
}
