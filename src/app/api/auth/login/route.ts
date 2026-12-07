import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";
import { isRecordValue } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

const INVALID_CREDENTIALS =
  "The email or school ID and password do not match.";
const DUMMY_PASSWORD_HASH =
  "$2b$12$HblZHJKzsMuVSJuWLWRHbebbIUvI9KERvtRNFeJJR1UuKadAambre";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Please enter your sign-in details and try again." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const identifier =
    isRecordValue(body) && typeof body.identifier === "string"
      ? body.identifier.trim()
      : "";
  const password =
    isRecordValue(body) && typeof body.password === "string"
      ? body.password
      : "";

  if (
    !identifier ||
    identifier.length > 128 ||
    !password ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return NextResponse.json(
      { message: "Please enter your sign-in details and try again." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const normalizedEmail = identifier.toLowerCase();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: normalizedEmail }, { school_id: identifier }],
      },
    });

    // Keep unknown identifiers on a bcrypt comparison path as well.
    const passwordMatches = await bcrypt.compare(
      password,
      user?.password_hash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      return NextResponse.json(
        { message: INVALID_CREDENTIALS },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    if (!user.email_verified) {
      return NextResponse.json(
        { message: "Please verify your school email before signing in." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }

    await createSession({
      userId: user.user_id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json(
      { message: "Signed in." },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Sign-in request failed.", error);
    return NextResponse.json(
      { message: "We could not complete the request. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
