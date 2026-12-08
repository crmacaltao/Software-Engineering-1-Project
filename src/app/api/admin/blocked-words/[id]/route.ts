import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const MAX_WORD_LENGTH = 100;

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function parseWord(body: unknown) {
  if (!isRecordValue(body) || typeof body.word !== "string") {
    return null;
  }

  const word = body.word.trim();
  return word.length > 0 && word.length <= MAX_WORD_LENGTH ? word : null;
}

function isUniqueConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

async function authorizeAdmin() {
  try {
    return { admin: await requireAdmin(), error: null };
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return { admin: null, error: response(error.message, error.statusCode) };
    }

    console.error("Blocked-word authorization failed.", error);
    return {
      admin: null,
      error: response(
        "We could not update blocked words. Please try again.",
        503,
      ),
    };
  }
}

function parseId(id: string) {
  if (!/^\d+$/.test(id)) {
    return null;
  }
  const parsed = Number(id);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { admin, error } = await authorizeAdmin();
  if (error || !admin) {
    return error ?? response("You are not allowed to do that.", 403);
  }

  const { id } = await context.params;
  const wordId = parseId(id);
  if (wordId === null) {
    return response("Blocked word not found.", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Enter a blocked word and try again.", 400);
  }

  const word = parseWord(body);
  if (!word) {
    return response(
      `Blocked words must be between 1 and ${MAX_WORD_LENGTH} characters.`,
      400,
    );
  }

  try {
    const duplicate = await prisma.blockedWord.findFirst({
      where: {
        word: { equals: word, mode: "insensitive" },
        word_id: { not: wordId },
      },
      select: { word_id: true },
    });
    if (duplicate) {
      return response("That word is already on the blocked-word list.", 409);
    }

    const updated = await prisma.blockedWord.updateMany({
      where: { word_id: wordId },
      data: { word },
    });
    if (updated.count !== 1) {
      return response("Blocked word not found.", 404);
    }
    return response("Blocked word updated.");
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return response("That word is already on the blocked-word list.", 409);
    }

    console.error("Blocked-word update failed.", error);
    return response("We could not update the blocked word. Please try again.", 503);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { admin, error } = await authorizeAdmin();
  if (error || !admin) {
    return error ?? response("You are not allowed to do that.", 403);
  }

  const { id } = await context.params;
  const wordId = parseId(id);
  if (wordId === null) {
    return response("Blocked word not found.", 404);
  }

  try {
    const removed = await prisma.blockedWord.deleteMany({
      where: { word_id: wordId },
    });
    if (removed.count !== 1) {
      return response("Blocked word not found.", 404);
    }
    return response("Blocked word removed.");
  } catch (error) {
    console.error("Blocked-word removal failed.", error);
    return response("We could not remove the blocked word. Please try again.", 503);
  }
}
