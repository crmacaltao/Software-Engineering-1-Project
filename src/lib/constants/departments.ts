export const DEPARTMENTS = [
  { value: "CCS", label: "College of Computer Studies (CCS)" },
  { value: "CBM", label: "College of Business and Management (CBM)" },
  { value: "COE", label: "College of Engineering (COE)" },
  {
    value: "CCJE",
    label: "College of Criminal Justice Education (CCJE)",
  },
  { value: "CTED", label: "College of Teacher Education (CTED)" },
  { value: "BSHM", label: "College of Hospitality Management (BSHM)" },
] as const;

export type Department = (typeof DEPARTMENTS)[number]["value"];
