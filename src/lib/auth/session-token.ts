import { errors, jwtVerify, SignJWT } from "jose";
import type { UserRole } from "@prisma/client";

export const SESSION_COOKIE_NAME = "tigerorgs_session";

export interface SessionPayload {
  userId: number;
  email: string;
  role: UserRole;
}

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;

  if (!secret || new TextEncoder().encode(secret).byteLength < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }

  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user: SessionPayload) {
  return new SignJWT({ email: user.email, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("tigerorgs")
    .setAudience("tigerorgs")
    .setSubject(String(user.userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSessionSecret());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSessionSecret(), {
      algorithms: ["HS256"],
      issuer: "tigerorgs",
      audience: "tigerorgs",
    });

    const userId = Number(payload.sub);
    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0 ||
      typeof payload.email !== "string" ||
      (payload.role !== "STUDENT" && payload.role !== "OSA_ADMIN")
    ) {
      return null;
    }

    return {
      userId,
      email: payload.email,
      role: payload.role,
    };
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return null;
    }

    throw error;
  }
}
