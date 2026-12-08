import assert from "node:assert/strict";
import test from "node:test";
import {
  getRetentionCutoffs,
  isAuthorizedCronRequest,
  parseDryRun,
} from "./retention";

test("computes content, report, and unverified-user cutoffs", () => {
  const now = new Date("2026-12-08T00:00:00.000Z");
  const cutoffs = getRetentionCutoffs(now);

  assert.equal(cutoffs.content.toISOString(), "2026-09-09T00:00:00.000Z");
  assert.equal(cutoffs.reports.toISOString(), "2025-12-08T00:00:00.000Z");
  assert.equal(
    cutoffs.unverifiedUsers.toISOString(),
    "2026-12-01T00:00:00.000Z",
  );
});

test("requires an exact bearer secret for cron authorization", () => {
  assert.equal(isAuthorizedCronRequest("Bearer test-secret", "test-secret"), true);
  assert.equal(isAuthorizedCronRequest("Bearer wrong-secret", "test-secret"), false);
  assert.equal(isAuthorizedCronRequest("test-secret", "test-secret"), false);
  assert.equal(isAuthorizedCronRequest(null, "test-secret"), false);
});

test("accepts only explicit true or false dry-run values", () => {
  assert.equal(parseDryRun("true"), true);
  assert.equal(parseDryRun("false"), false);
  assert.equal(parseDryRun(null), false);
  assert.equal(parseDryRun("yes"), null);
});
