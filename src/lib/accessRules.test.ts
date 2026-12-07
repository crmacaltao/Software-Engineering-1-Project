import assert from "node:assert/strict";
import test from "node:test";
import {
  getAccessRuleViolation,
  MAX_REQUESTS_PER_WINDOW,
  REJECTION_COOLDOWN_DAYS,
} from "./accessRules";

const now = new Date("2026-01-08T00:00:00.000Z");
const cleanRequestState = {
  pendingRequestExists: false,
  requestCountInWindow: 0,
  latestRejectionAt: null,
  now,
};

test("blocks another request while one is pending for the organization", () => {
  const violation = getAccessRuleViolation({
    ...cleanRequestState,
    pendingRequestExists: true,
  });

  assert.equal(violation?.code, "PENDING_REQUEST_EXISTS");
});

test("allows two requests in the rolling window and blocks the third", () => {
  assert.equal(
    getAccessRuleViolation({
      ...cleanRequestState,
      requestCountInWindow: MAX_REQUESTS_PER_WINDOW - 1,
    }),
    null,
  );
  assert.equal(
    getAccessRuleViolation({
      ...cleanRequestState,
      requestCountInWindow: MAX_REQUESTS_PER_WINDOW,
    })?.code,
    "WEEKLY_LIMIT_REACHED",
  );
});

test("enforces the rejection cooldown up to, but not including, its boundary", () => {
  const cooldownMilliseconds =
    REJECTION_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

  assert.equal(
    getAccessRuleViolation({
      ...cleanRequestState,
      latestRejectionAt: new Date(now.getTime() - cooldownMilliseconds + 1),
    })?.code,
    "REJECTION_COOLDOWN",
  );
  assert.equal(
    getAccessRuleViolation({
      ...cleanRequestState,
      latestRejectionAt: new Date(now.getTime() - cooldownMilliseconds),
    }),
    null,
  );
});
