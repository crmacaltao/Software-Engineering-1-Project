import Link from "next/link";
import AssetImage from "@/components/asset-image";
import { UI_ASSETS } from "@/lib/ui-assets";
import { verifyEmailToken } from "@/lib/email-verification";

type VerifyPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;
  const result = token ? await verifyEmailToken(token) : "invalid";

  const content =
    result === "verified"
      ? {
          title: "Email verified",
          message: "Your account is ready. You can now sign in.",
          action: "Go to sign in",
          href: "/login",
        }
      : result === "expired"
        ? {
            title: "Verification link expired",
            message:
              "This verification link has expired. Submit your registration details again to request a fresh link.",
            action: "Return to registration",
            href: "/register",
          }
        : {
            title: "Verification link unavailable",
            message:
              "This link is invalid or has already been used. Sign in if your email is verified, or register to request a new link.",
            action: "Continue",
            href: "/login",
          };

  return (
    <main className="mx-auto flex w-full max-w-lg items-center px-4 py-8 sm:px-6 sm:py-10">
      <section className="w-full rounded-2xl border border-forest/10 bg-white p-7 text-center shadow-sm sm:p-9">
        <AssetImage
          alt=""
          className="mx-auto mb-3 h-12 w-12 rounded-lg"
          fallback="logo"
          filename={UI_ASSETS.favicon512}
        />
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          TigerOrgs
        </p>
        <h1 className="mt-4 text-3xl font-bold text-forest">{content.title}</h1>
        <p className="mt-3 leading-7 text-slate-600">{content.message}</p>
        <Link
          className="mt-7 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
          href={content.href}
        >
          {content.action}
        </Link>
      </section>
    </main>
  );
}
