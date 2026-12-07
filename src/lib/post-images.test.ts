import assert from "node:assert/strict";
import test from "node:test";
import { getPostImageType } from "./post-images";

test("recognizes JPEG, PNG, and WebP image signatures", () => {
  assert.equal(
    getPostImageType(new Uint8Array([0xff, 0xd8, 0xff, 0x00])),
    "image/jpeg",
  );
  assert.equal(
    getPostImageType(
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    ),
    "image/png",
  );

  const webp = new Uint8Array(12);
  webp.set([0x52, 0x49, 0x46, 0x46], 0);
  webp.set([0x57, 0x45, 0x42, 0x50], 8);
  assert.equal(getPostImageType(webp), "image/webp");
});

test("rejects unsupported and incomplete image signatures", () => {
  assert.equal(getPostImageType(new Uint8Array([0xff, 0xd8])), null);
  assert.equal(getPostImageType(new Uint8Array([0x47, 0x49, 0x46, 0x38])), null);
});
