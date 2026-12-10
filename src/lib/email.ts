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

export class VerificationEmailConfigurationError extends Error {
  constructor() {
    super("The verification email app URL is not configured correctly.");
    this.name = "VerificationEmailConfigurationError";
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

export function buildVerificationUrl(appUrl: string | undefined, token: string) {
  const normalizedAppUrl = appUrl?.trim().replace(/\/+$/, "");
  if (!normalizedAppUrl) {
    throw new VerificationEmailConfigurationError();
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(normalizedAppUrl);
  } catch {
    throw new VerificationEmailConfigurationError();
  }

  if (
    !["http:", "https:"].includes(baseUrl.protocol) ||
    baseUrl.username ||
    baseUrl.password ||
    baseUrl.pathname !== "/" ||
    baseUrl.search ||
    baseUrl.hash
  ) {
    throw new VerificationEmailConfigurationError();
  }

  const verificationUrl = new URL(`${baseUrl.origin}/verify`);
  verificationUrl.searchParams.set("token", token);
  return verificationUrl.toString();
}

export function renderVerificationEmail(verificationUrl: string) {
  return {
    subject: "Verify your TigerOrgs account",
    text: [
      "You registered for TigerOrgs with this email address at Naga College Foundation.",
      "Open this link to verify your email address. The link expires in 24 hours:",
      "",
      verificationUrl,
    ].join("\n"),
    html: [
      "<p>You registered for TigerOrgs with this email address at Naga College Foundation.</p>",
      "<p>Use the button below to verify your email address. This link expires in 24 hours.</p>",
      `<p><a href="${verificationUrl}" style="display:inline-block;background-color:#14532d;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Verify email</a></p>`,
      "<p>If the button doesn't work, copy this link into your browser:</p>",
      `<p>${verificationUrl}</p>`,
    ].join(""),
  };
}

export async function sendVerificationEmail(email: string, token: string) {
  let verificationUrl: string;
  try {
    verificationUrl = buildVerificationUrl(process.env.APP_URL, token);
  } catch {
    console.error(
      "Verification email configuration error: APP_URL must be an absolute HTTP(S) origin.",
    );
    throw new VerificationEmailConfigurationError();
  }

  const configuration = getEmailDeliveryConfiguration(process.env);

  if (configuration.method === "console") {
    console.log("Development verification link:", verificationUrl);
    return;
  }
  if (configuration.method === "unconfigured") {
    throw new Error("Verification email delivery is not configured.");
  }

  const message = {
    from: configuration.from,
    to: email,
    ...renderVerificationEmail(verificationUrl),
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
