import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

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

export async function POST(request: Request) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }

    console.error("Blocked-word authorization failed.", error);
    return response("We could not update blocked words. Please try again.", 503);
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
      where: { word: { equals: word, mode: "insensitive" } },
      select: { word_id: true },
    });
    if (duplicate) {
      return response("That word is already on the blocked-word list.", 409);
    }

    await prisma.blockedWord.create({
      data: { word, added_by: admin.user_id },
    });
    return response("Blocked word added.", 201);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return response("That word is already on the blocked-word list.", 409);
    }

    console.error("Blocked-word creation failed.", error);
    return response("We could not add the blocked word. Please try again.", 503);
  }
}
