import assert from "node:assert/strict";
import test from "node:test";
import { findBlockedWords } from "./contentFilter";

test("matches text without regard to letter case", () => {
  assert.deepEqual(findBlockedWords("A BAD word", ["bad"]), ["bad"]);
});

test("matches spaces inserted between letters", () => {
  assert.deepEqual(findBlockedWords("That is b a d.", ["bad"]), ["bad"]);
});

test("matches punctuation inserted between letters", () => {
  assert.deepEqual(findBlockedWords("That is b-@.d.", ["bad"]), ["bad"]);
});

test("matches zero as the letter o", () => {
  assert.deepEqual(findBlockedWords("b0b", ["bob"]), ["bob"]);
});

test("matches one as the letter i", () => {
  assert.deepEqual(findBlockedWords("p1n", ["pin"]), ["pin"]);
});

test("matches one as the letter l", () => {
  assert.deepEqual(findBlockedWords("1u11", ["lull"]), ["lull"]);
});

test("matches three as the letter e", () => {
  assert.deepEqual(findBlockedWords("h3llo", ["hello"]), ["hello"]);
});

test("matches four as the letter a", () => {
  assert.deepEqual(findBlockedWords("c4t", ["cat"]), ["cat"]);
});

test("matches at sign as the letter a", () => {
  assert.deepEqual(findBlockedWords("c@t", ["cat"]), ["cat"]);
});

test("matches five as the letter s", () => {
  assert.deepEqual(findBlockedWords("pa55", ["pass"]), ["pass"]);
});

test("matches dollar sign as the letter s", () => {
  assert.deepEqual(findBlockedWords("pa$$", ["pass"]), ["pass"]);
});

test("does not match a blocked sequence inside a longer word", () => {
  assert.deepEqual(findBlockedWords("passage", ["ass"]), []);
});

test("matches multiple blocked words and preserves their stored spelling", () => {
  assert.deepEqual(
    findBlockedWords("B4D and N0PE", ["bad", "nope", "unused"]),
    ["bad", "nope"],
  );
});

test("normalizes accented letters", () => {
  assert.deepEqual(findBlockedWords("café", ["cafe"]), ["cafe"]);
});

test("ignores blocked entries with no letters or numbers", () => {
  assert.deepEqual(findBlockedWords("some text", ["---", "..."]), []);
});
