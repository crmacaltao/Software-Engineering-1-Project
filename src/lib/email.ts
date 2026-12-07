import { Resend } from "resend";

const VERIFICATION_LIFETIME_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export { RESEND_COOLDOWN_MS, VERIFICATION_LIFETIME_MS };

export function getVerificationExpiry() {
  return new Date(Date.now() + VERIFICATION_LIFETIME_MS);
}

export async function sendVerificationEmail(email: string, token: string) {
  const appUrl = process.env.APP_URL;

  if (!appUrl && process.env.NODE_ENV === "production") {
    throw new Error("APP_URL must be configured in production.");
  }

  const verificationUrl = new URL("/verify", appUrl ?? "http://localhost:3000");
  verificationUrl.searchParams.set("token", token);

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === "development") {
      console.log("Development verification link:", verificationUrl.toString());
      return;
    }

    throw new Error("RESEND_API_KEY is not configured.");
  }

  const from = process.env.EMAIL_FROM;
  if (!from) {
    throw new Error("EMAIL_FROM is not configured.");
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: "Verify your TigerOrgs account",
    text: `Verify your TigerOrgs account by opening this link: ${verificationUrl.toString()}`,
    html: `<p>Verify your TigerOrgs account by opening this link:</p><p><a href="${verificationUrl.toString()}">Verify email</a></p><p>This link expires in 24 hours.</p>`,
  });

  if (error) {
    console.error("Resend could not deliver a verification email.");
    throw new Error("Verification email delivery failed.");
  }
}
