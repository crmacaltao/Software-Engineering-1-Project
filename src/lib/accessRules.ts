import { AccessRequestStatus, type Prisma } from "@prisma/client";

export const MAX_REQUESTS_PER_WINDOW = 3;
export const REQUEST_WINDOW_DAYS = 7;
export const REJECTION_COOLDOWN_DAYS = 3;

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const REQUEST_WINDOW_MILLISECONDS =
  REQUEST_WINDOW_DAYS * DAY_IN_MILLISECONDS;
const REJECTION_COOLDOWN_MILLISECONDS =
  REJECTION_COOLDOWN_DAYS * DAY_IN_MILLISECONDS;

export type AccessRuleCode =
  | "PENDING_REQUEST_EXISTS"
  | "WEEKLY_LIMIT_REACHED"
  | "REJECTION_COOLDOWN";

export class AccessRuleError extends Error {
  constructor(
    readonly code: AccessRuleCode,
    message: string,
  ) {
    super(message);
    this.name = "AccessRuleError";
  }
}

export function getAccessRuleViolation({
  pendingRequestExists,
  requestCountInWindow,
  latestRejectionAt,
  now,
}: {
  pendingRequestExists: boolean;
  requestCountInWindow: number;
  latestRejectionAt: Date | null;
  now: Date;
}) {
  if (pendingRequestExists) {
    return new AccessRuleError(
      "PENDING_REQUEST_EXISTS",
      "You already have a pending request for this organization.",
    );
  }

  if (requestCountInWindow >= MAX_REQUESTS_PER_WINDOW) {
    return new AccessRuleError(
      "WEEKLY_LIMIT_REACHED",
      `You can submit up to ${MAX_REQUESTS_PER_WINDOW} organization access requests every ${REQUEST_WINDOW_DAYS} days.`,
    );
  }

  if (
    latestRejectionAt &&
    now.getTime() - latestRejectionAt.getTime() <
      REJECTION_COOLDOWN_MILLISECONDS
  ) {
    return new AccessRuleError(
      "REJECTION_COOLDOWN",
      `Wait ${REJECTION_COOLDOWN_DAYS} days after a rejection before requesting access to this organization again.`,
    );
  }

  return null;
}

export async function assertCanSubmitAccessRequest(
  transaction: Prisma.TransactionClient,
  userId: number,
  orgId: number,
  now = new Date(),
) {
  const pendingRequest = await transaction.accessRequest.findFirst({
    where: {
      user_id: userId,
      org_id: orgId,
      status: AccessRequestStatus.PENDING,
    },
    select: { request_id: true },
  });

  const windowStart = new Date(now.getTime() - REQUEST_WINDOW_MILLISECONDS);
  const requestsInWindow = await transaction.accessRequest.count({
    where: {
      user_id: userId,
      submitted_at: { gt: windowStart },
    },
  });

  const latestRejectedRequest = await transaction.accessRequest.findFirst({
    where: {
      user_id: userId,
      org_id: orgId,
      status: AccessRequestStatus.REJECTED,
      reviewed_at: { not: null },
    },
    orderBy: { reviewed_at: "desc" },
    select: { reviewed_at: true },
  });

  const violation = getAccessRuleViolation({
    pendingRequestExists: Boolean(pendingRequest),
    requestCountInWindow: requestsInWindow,
    latestRejectionAt: latestRejectedRequest?.reviewed_at ?? null,
    now,
  });

  if (violation) {
    throw violation;
  }
}
