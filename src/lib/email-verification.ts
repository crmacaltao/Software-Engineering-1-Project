import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type VerificationResult = "verified" | "expired" | "invalid";

export function createVerificationToken() {
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");

  return { token, tokenHash };
}

export function hashVerificationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function verifyEmailToken(
  token: string,
): Promise<VerificationResult> {
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return "invalid";
  }

  const tokenHash = hashVerificationToken(token);
  const user = await prisma.user.findFirst({
    where: { verification_token: tokenHash },
    select: {
      user_id: true,
      email_verified: true,
      token_expires_at: true,
    },
  });

  if (!user) {
    return "invalid";
  }

  if (user.email_verified) {
    return "verified";
  }

  const now = new Date();
  if (user.token_expires_at <= now) {
    return "expired";
  }

  const updated = await prisma.user.updateMany({
    where: {
      user_id: user.user_id,
      verification_token: tokenHash,
      email_verified: false,
      token_expires_at: { gt: now },
    },
    data: {
      email_verified: true,
      verification_token: "",
    },
  });

  if (updated.count === 1) {
    return "verified";
  }

  const currentUser = await prisma.user.findUnique({
    where: { user_id: user.user_id },
    select: { email_verified: true },
  });

  return currentUser?.email_verified ? "verified" : "expired";
}
