import { Prisma } from "@prisma/client";
import bcrypt from "bcrypt";
import { NextResponse } from "next/server";
import {
  getVerificationExpiry,
  RESEND_COOLDOWN_MS,
  VERIFICATION_LIFETIME_MS,
  VerificationEmailConfigurationError,
  sendVerificationEmail,
} from "@/lib/email";
import {
  createVerificationToken,
} from "@/lib/email-verification";
import { prisma } from "@/lib/prisma";
import { parseRegistrationInput } from "@/lib/auth/validation";

const REGISTRATION_MESSAGE =
  "If these details can be used to create an account, a verification link will be sent to your school email.";
const INVALID_MESSAGE = "Please review your details and try again.";

function isUniqueConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function registrationResponse(message: string, status = 202) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

function emailFailureResponse(error: unknown) {
  if (error instanceof VerificationEmailConfigurationError) {
    return registrationResponse(
      "Verification email is unavailable because the app URL is not configured correctly. Please contact support.",
      503,
    );
  }

  return registrationResponse(
    "We couldn't send the verification email. Please try again.",
    503,
  );
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return registrationResponse(INVALID_MESSAGE, 400);
  }

  const input = parseRegistrationInput(body);
  if (!input) {
    return registrationResponse(INVALID_MESSAGE, 400);
  }

  try {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: input.email }, { school_id: input.school_id }],
      },
      select: {
        user_id: true,
        email: true,
        school_id: true,
        email_verified: true,
        token_expires_at: true,
      },
    });

    if (existing) {
      const lastSentAt =
        existing.token_expires_at.getTime() - VERIFICATION_LIFETIME_MS;
      const canResend =
        existing.email === input.email &&
        existing.school_id === input.school_id &&
        !existing.email_verified &&
        Date.now() - lastSentAt >= RESEND_COOLDOWN_MS;

      if (canResend) {
        const { token, tokenHash } = createVerificationToken();
        try {
          await sendVerificationEmail(existing.email, token);
        } catch (error) {
          return emailFailureResponse(error);
        }

        await prisma.user.update({
          where: { user_id: existing.user_id },
          data: {
            verification_token: tokenHash,
            token_expires_at: getVerificationExpiry(),
          },
        });
      }

      return registrationResponse(REGISTRATION_MESSAGE);
    }

    const { token, tokenHash } = createVerificationToken();
    const user = await prisma.user.create({
      data: {
        school_id: input.school_id,
        email: input.email,
        password_hash: await bcrypt.hash(input.password, 12),
        first_name: input.first_name,
        last_name: input.last_name,
        department: input.department,
        role: "STUDENT",
        email_verified: false,
        verification_token: tokenHash,
        token_expires_at: getVerificationExpiry(),
      },
      select: { user_id: true, email: true },
    });

    try {
      await sendVerificationEmail(user.email, token);
    } catch (error) {
      await prisma.user.deleteMany({
        where: {
          user_id: user.user_id,
          email_verified: false,
          verification_token: tokenHash,
        },
      });
      return emailFailureResponse(error);
    }

    return registrationResponse(REGISTRATION_MESSAGE);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return registrationResponse(REGISTRATION_MESSAGE);
    }

    console.error("Registration request failed.", error);
    return registrationResponse(
      "We could not complete the request. Please try again later.",
      503,
    );
  }
}
