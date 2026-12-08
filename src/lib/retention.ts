import { timingSafeEqual } from "node:crypto";

export const RETENTION_DAYS = {
  content: 90,
  reports: 365,
  unverifiedUsers: 7,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export function getRetentionCutoffs(now: Date) {
  return {
    content: new Date(now.getTime() - RETENTION_DAYS.content * DAY_MS),
    reports: new Date(now.getTime() - RETENTION_DAYS.reports * DAY_MS),
    unverifiedUsers: new Date(
      now.getTime() - RETENTION_DAYS.unverifiedUsers * DAY_MS,
    ),
  };
}

export function isAuthorizedCronRequest(
  authorizationHeader: string | null,
  secret: string,
) {
  const match = authorizationHeader?.match(/^Bearer (.+)$/i);
  if (!match || !secret) {
    return false;
  }

  const provided = Buffer.from(match[1]);
  const expected = Buffer.from(secret);
  return (
    provided.length === expected.length && timingSafeEqual(provided, expected)
  );
}

export function parseDryRun(value: string | null): boolean | null {
  if (value === null || value.toLowerCase() === "false") {
    return false;
  }
  if (value.toLowerCase() === "true") {
    return true;
  }
  return null;
}
