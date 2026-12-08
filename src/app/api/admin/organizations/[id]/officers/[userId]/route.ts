import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string; userId: string }>;
};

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

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }
    console.error("Officer removal authorization failed.", error);
    return response("We could not remove the officer. Please try again.", 503);
  }

  const { id, userId: userIdValue } = await context.params;
  const orgId = parseId(id);
  const userId = parseId(userIdValue);
  if (!orgId || !userId) {
    return response("Organization officer not found.", 404);
  }

  try {
    const removed = await prisma.orgAccess.deleteMany({
      where: {
        org_id: orgId,
        user_id: userId,
        status: "APPROVED",
      },
    });
    if (removed.count !== 1) {
      return response("Organization officer not found.", 404);
    }

    return response(
      "Officer access removed. Their access request and past posts remain in the history.",
    );
  } catch (error) {
    console.error("Officer access removal failed.", error);
    return response("We could not remove the officer. Please try again.", 503);
  }
}
