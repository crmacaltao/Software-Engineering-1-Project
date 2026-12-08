import assert from "node:assert/strict";
import test from "node:test";
import { getSafeReturnPath } from "./redirect";

test("keeps an internal return path and its query string", () => {
  assert.equal(
    getSafeReturnPath("/organizations?search=engineering&page=2"),
    "/organizations?search=engineering&page=2",
  );
});

test("rejects absolute and protocol-relative destinations", () => {
  assert.equal(getSafeReturnPath("https://example.com"), "/feed");
  assert.equal(getSafeReturnPath("//example.com"), "/feed");
});

test("rejects backslash-based external destinations", () => {
  assert.equal(getSafeReturnPath("/\\example.com"), "/feed");
});

test("uses the default for missing or repeated values", () => {
  assert.equal(getSafeReturnPath(undefined), "/feed");
  assert.equal(getSafeReturnPath(["/feed", "/account"]), "/feed");
});
