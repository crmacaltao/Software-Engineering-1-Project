import { DEPARTMENTS } from "@/lib/constants/departments";

export interface RegistrationInput {
  school_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: string;
  password: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseRegistrationInput(
  value: unknown,
): RegistrationInput | null {
  if (!isRecord(value)) {
    return null;
  }

  const schoolId =
    typeof value.school_id === "string" ? value.school_id.trim() : "";
  const firstName =
    typeof value.first_name === "string" ? value.first_name.trim() : "";
  const lastName =
    typeof value.last_name === "string" ? value.last_name.trim() : "";
  const email =
    typeof value.email === "string" ? value.email.trim().toLowerCase() : "";
  const department =
    typeof value.department === "string" ? value.department : "";
  const password = typeof value.password === "string" ? value.password : "";
  const confirmation =
    typeof value.password_confirmation === "string"
      ? value.password_confirmation
      : "";

  if (
    schoolId.length < 2 ||
    schoolId.length > 64 ||
    firstName.length < 1 ||
    firstName.length > 80 ||
    lastName.length < 1 ||
    lastName.length > 80 ||
    !/^[^\s@]+@gbox\.ncf\.edu\.ph$/i.test(email) ||
    !DEPARTMENTS.some((item) => item.value === department) ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72 ||
    password !== confirmation
  ) {
    return null;
  }

  return {
    school_id: schoolId,
    first_name: firstName,
    last_name: lastName,
    email,
    department,
    password,
  };
}

export function isRecordValue(value: unknown): value is Record<string, unknown> {
  return isRecord(value);
}

export function isValidNewPassword(password: string) {
  return (
    password.length >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}
