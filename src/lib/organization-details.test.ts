import assert from "node:assert/strict";
import test from "node:test";
import { normalizeOptionalOrganizationDetails } from "./organization-details";

test("normalizes empty optional organization profile fields to null", () => {
  assert.deepEqual(normalizeOptionalOrganizationDetails("", "  ", null), {
    description: null,
    contact_email: null,
    contact_number: null,
  });
});

test("trims profile details and normalizes contact email casing", () => {
  assert.deepEqual(
    normalizeOptionalOrganizationDetails(
      "  Student community  ",
      "  TIGERS@NCF.EDU.PH ",
      "  123-456 ",
    ),
    {
      description: "Student community",
      contact_email: "tigers@ncf.edu.ph",
      contact_number: "123-456",
    },
  );
});

test("rejects malformed or oversized optional profile details", () => {
  assert.equal(
    normalizeOptionalOrganizationDetails("", "not-an-email", ""),
    null,
  );
  assert.equal(
    normalizeOptionalOrganizationDetails(4, "", ""),
    null,
  );
  assert.equal(
    normalizeOptionalOrganizationDetails("x".repeat(5001), "", ""),
    null,
  );
});
