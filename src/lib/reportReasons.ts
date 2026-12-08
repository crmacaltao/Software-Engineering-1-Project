export const REPORT_REASONS = [
  { value: "SPAM", label: "Spam or misleading promotion" },
  { value: "HARASSMENT", label: "Harassment or bullying" },
  { value: "HATE_SPEECH", label: "Hate speech or discrimination" },
  { value: "SEXUAL_CONTENT", label: "Sexual or explicit content" },
  { value: "VIOLENCE", label: "Violence or threats" },
  { value: "MISINFORMATION", label: "Misleading information" },
  { value: "OTHER", label: "Other" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export function isReportReason(value: unknown): value is ReportReason {
  return (
    typeof value === "string" &&
    REPORT_REASONS.some((reason) => reason.value === value)
  );
}

export function getReportReasonLabel(value: string) {
  return (
    REPORT_REASONS.find((reason) => reason.value === value)?.label ?? value
  );
}

export function isExactlyOneTarget(
  postId: number | null,
  commentId: number | null,
) {
  return (postId !== null) !== (commentId !== null);
}
