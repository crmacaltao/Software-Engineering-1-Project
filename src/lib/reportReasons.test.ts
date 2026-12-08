import assert from "node:assert/strict";
import test from "node:test";
import { isExactlyOneTarget, isReportReason } from "./reportReasons";

test("accepts a post-only report target", () => {
  assert.equal(isExactlyOneTarget(1, null), true);
});

test("accepts a comment-only report target", () => {
  assert.equal(isExactlyOneTarget(null, 1), true);
});

test("rejects reports with both targets or neither target", () => {
  assert.equal(isExactlyOneTarget(1, 2), false);
  assert.equal(isExactlyOneTarget(null, null), false);
});

test("accepts only configured report reasons", () => {
  assert.equal(isReportReason("SPAM"), true);
  assert.equal(isReportReason("OTHER"), true);
  assert.equal(isReportReason("FREE_TEXT"), false);
  assert.equal(isReportReason(null), false);
});
