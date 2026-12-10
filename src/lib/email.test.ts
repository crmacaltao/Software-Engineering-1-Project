import assert from "node:assert/strict";
import test from "node:test";
import {
  buildVerificationUrl,
  renderVerificationEmail,
} from "./email";

test("renders the same absolute verification URL in the HTML and text email", () => {
  const verificationUrl = buildVerificationUrl(
    "https://tigerorgs.example/",
    "token+with&reserved",
  );
  const email = renderVerificationEmail(verificationUrl);

  assert.equal(
    verificationUrl,
    "https://tigerorgs.example/verify?token=token%2Bwith%26reserved",
  );
  assert.ok(email.html.includes(`href="${verificationUrl}"`));
  assert.ok(email.html.includes(`<p>${verificationUrl}</p>`));
  assert.ok(email.text.includes(`\n${verificationUrl}`));
  assert.match(email.subject, /Verify your TigerOrgs account/);
  assert.match(email.html, /Naga College Foundation/);
  assert.match(email.text, /You registered for TigerOrgs with this email address/);
});

test("rejects a missing or relative APP_URL", () => {
  assert.throws(() => buildVerificationUrl(undefined, "token"));
  assert.throws(() => buildVerificationUrl("/app", "token"));
});

test("trims trailing slashes while using the app verification route", () => {
  assert.equal(
    buildVerificationUrl("https://tigerorgs.example///", "abc123"),
    "https://tigerorgs.example/verify?token=abc123",
  );
});
