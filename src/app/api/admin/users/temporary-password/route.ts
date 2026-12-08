import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { isRecordValue, isValidNewPassword } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

function response(message: string, status = 200) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response(error.message, error.statusCode);
    }

    console.error("Temporary password authorization failed.", error);
    return response(
      "We could not reset the password. Please try again.",
      503,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response("Check the school ID and temporary password.", 400);
  }

  const schoolId =
    isRecordValue(body) && typeof body.school_id === "string"
      ? body.school_id.trim()
      : "";
  const password =
    isRecordValue(body) && typeof body.password === "string"
      ? body.password
      : "";
  const confirmation =
    isRecordValue(body) && typeof body.password_confirmation === "string"
      ? body.password_confirmation
      : "";
  const inPersonVerified =
    isRecordValue(body) && body.in_person_verified === true;

  if (
    schoolId.length < 2 ||
    schoolId.length > 64 ||
    !isValidNewPassword(password) ||
    password !== confirmation ||
    !inPersonVerified
  ) {
    return response(
      "Verify the student's school ID in person and use matching passwords of at least 8 characters.",
      400,
    );
  }

  try {
    const student = await prisma.user.findFirst({
      where: { school_id: schoolId, role: "STUDENT" },
      select: { user_id: true },
    });
    if (!student) {
      return response("No student was found with that school ID.", 404);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const updated = await prisma.user.updateMany({
      where: {
        user_id: student.user_id,
        school_id: schoolId,
        role: "STUDENT",
      },
      data: { password_hash: passwordHash },
    });
    if (updated.count !== 1) {
      return response(
        "The student record changed. Look up the school ID again.",
        409,
      );
    }

    return response("Temporary password set. Provide it directly to the student.");
  } catch (error) {
    console.error("Temporary password reset failed.", error);
    return response(
      "We could not reset the password. Please try again.",
      503,
    );
  }
}
