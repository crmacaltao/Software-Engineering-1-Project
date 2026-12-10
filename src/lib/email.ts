import { Resend } from "resend";
import nodemailer from "nodemailer";

const VERIFICATION_LIFETIME_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export { RESEND_COOLDOWN_MS, VERIFICATION_LIFETIME_MS };

export class VerificationEmailDeliveryError extends Error {
  constructor() {
    super("Verification email could not be sent.");
    this.name = "VerificationEmailDeliveryError";
  }
}

type EmailDeliveryConfiguration =
  | {
      method: "smtp";
      from: string;
      host: string;
      port: number;
      user: string;
      password: string;
      secure: true;
    }
  | { method: "resend"; from: string; apiKey: string }
  | { method: "console" }
  | { method: "unconfigured" };

export function getEmailDeliveryConfiguration(
  env: NodeJS.ProcessEnv,
): EmailDeliveryConfiguration {
  const from = env.EMAIL_FROM?.trim();
  const host = env.SMTP_HOST?.trim();
  const portValue = env.SMTP_PORT?.trim();
  const user = env.SMTP_USER?.trim();
  const password = env.SMTP_PASS;

  if (from && host && portValue && user && password) {
    const port = Number(portValue);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("SMTP_PORT must be a valid port number.");
    }

    return {
      method: "smtp",
      from,
      host,
      port,
      user,
      password,
      secure: true,
    };
  }

  const apiKey = env.RESEND_API_KEY?.trim();
  if (from && apiKey) {
    return { method: "resend", from, apiKey };
  }

  if (env.NODE_ENV === "development") {
    return { method: "console" };
  }

  return { method: "unconfigured" };
}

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
  const configuration = getEmailDeliveryConfiguration(process.env);

  if (configuration.method === "console") {
    console.log("Development verification link:", verificationUrl.toString());
    return;
  }
  if (configuration.method === "unconfigured") {
    throw new Error("Verification email delivery is not configured.");
  }

  const message = {
    from: configuration.from,
    to: email,
    subject: "Verify your TigerOrgs account",
    text: `Verify your TigerOrgs account by opening this link: ${verificationUrl.toString()}`,
    html: `<p>Verify your TigerOrgs account by opening this link:</p><p><a href="${verificationUrl.toString()}">Verify email</a></p><p>This link expires in 24 hours.</p>`,
  };

  try {
    if (configuration.method === "smtp") {
      const transporter = nodemailer.createTransport({
        host: configuration.host,
        port: configuration.port,
        secure: configuration.secure,
        auth: {
          user: configuration.user,
          pass: configuration.password,
        },
      });
      await transporter.sendMail(message);
      return;
    }

    const resend = new Resend(configuration.apiKey);
    const { error } = await resend.emails.send(message);
    if (error) {
      throw new VerificationEmailDeliveryError();
    }
  } catch {
    throw new VerificationEmailDeliveryError();
  }
}
