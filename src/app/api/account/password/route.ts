import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { isRecordValue, isValidNewPassword } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

const INVALID_PASSWORD_MESSAGE =
  "Unable to update your password. Check your current password and try again.";

export async function POST(request: Request) {
  let user;

  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.statusCode, headers: { "Cache-Control": "no-store" } },
      );
    }

    console.error("Password update authorization failed.", error);
    return NextResponse.json(
      { message: "We could not complete the request. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: INVALID_PASSWORD_MESSAGE },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const currentPassword =
    isRecordValue(body) && typeof body.current_password === "string"
      ? body.current_password
      : "";
  const newPassword =
    isRecordValue(body) && typeof body.new_password === "string"
      ? body.new_password
      : "";
  const confirmation =
    isRecordValue(body) && typeof body.password_confirmation === "string"
      ? body.password_confirmation
      : "";

  if (
    !currentPassword ||
    !isValidNewPassword(newPassword) ||
    newPassword !== confirmation
  ) {
    return NextResponse.json(
      { message: INVALID_PASSWORD_MESSAGE },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const userWithPassword = await prisma.user.findUnique({
      where: { user_id: user.user_id },
      select: { password_hash: true },
    });

    if (
      !userWithPassword ||
      !(await bcrypt.compare(currentPassword, userWithPassword.password_hash))
    ) {
      return NextResponse.json(
        { message: INVALID_PASSWORD_MESSAGE },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    await prisma.user.update({
      where: { user_id: user.user_id },
      data: { password_hash: await bcrypt.hash(newPassword, 12) },
    });

    return NextResponse.json(
      { message: "Your password has been updated." },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Password update failed.", error);
    return NextResponse.json(
      { message: "We could not complete the request. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
