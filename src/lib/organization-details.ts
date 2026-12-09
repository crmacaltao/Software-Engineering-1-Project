type OptionalOrganizationDetails = {
  description: string | null;
  contact_email: string | null;
  contact_number: string | null;
};

function optionalText(value: unknown, maximumLength: number) {
  if (value === undefined || value === null) {
    return "";
  }
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length <= maximumLength ? trimmed : null;
}

export function normalizeOptionalOrganizationDetails(
  descriptionValue: unknown,
  contactEmailValue: unknown,
  contactNumberValue: unknown,
): OptionalOrganizationDetails | null {
  const description = optionalText(descriptionValue, 5000);
  const contactEmailValueNormalized = optionalText(contactEmailValue, 254);
  const contactEmail =
    contactEmailValueNormalized === null
      ? null
      : contactEmailValueNormalized.toLowerCase();
  const contactNumber = optionalText(contactNumberValue, 40);

  if (
    description === null ||
    contactEmail === null ||
    contactNumber === null ||
    (contactEmail.length > 0 &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))
  ) {
    return null;
  }

  return {
    description: description || null,
    contact_email: contactEmail || null,
    contact_number: contactNumber || null,
  };
}
