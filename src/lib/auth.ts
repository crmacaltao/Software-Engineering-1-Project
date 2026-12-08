import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasActiveOfficerAccess } from "@/lib/organization-management";
import { createSession, destroySession, getSession } from "@/lib/auth/session";
import type { SessionPayload } from "@/lib/auth/session";

export { createSession, destroySession, getSession };
export type { SessionPayload };

const AUTH_USER_SELECT = {
  user_id: true,
  email: true,
  first_name: true,
  last_name: true,
  department: true,
  role: true,
  email_verified: true,
} as const;

export type AuthenticatedUser = {
  user_id: number;
  email: string;
  first_name: string;
  last_name: string;
  department: string;
  role: UserRole;
  email_verified: boolean;
};

export class AuthorizationError extends Error {
  constructor(
    readonly statusCode: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const session = await getSession();

  if (!session) {
    throw new AuthorizationError(401, "Please sign in to continue.");
  }

  const user = await prisma.user.findUnique({
    where: { user_id: session.userId },
    select: AUTH_USER_SELECT,
  });

  if (!user || !user.email_verified) {
    throw new AuthorizationError(401, "Please sign in to continue.");
  }

  return user;
}

export async function requireAdmin() {
  const user = await requireUser();

  if (user.role !== UserRole.OSA_ADMIN) {
    throw new AuthorizationError(403, "You are not allowed to do that.");
  }

  return user;
}

export async function requireOrgOfficer(orgId: number) {
  const user = await requireUser();

  if (
    user.role !== UserRole.STUDENT ||
    !Number.isSafeInteger(orgId) ||
    orgId <= 0
  ) {
    throw new AuthorizationError(403, "You are not allowed to do that.");
  }

  const access = await prisma.orgAccess.findUnique({
    where: {
      user_id_org_id: {
        user_id: user.user_id,
        org_id: orgId,
      },
    },
    select: {
      status: true,
      organization: { select: { status: true } },
    },
  });

  if (
    !hasActiveOfficerAccess(
      user.role,
      access?.status ?? null,
      access?.organization.status ?? null,
    )
  ) {
    throw new AuthorizationError(403, "You are not allowed to do that.");
  }

  return user;
}
