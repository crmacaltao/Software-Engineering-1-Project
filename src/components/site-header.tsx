import Link from "next/link";
import { getSession } from "@/lib/auth";
import { UserRole } from "@prisma/client";
import AssetImage from "./asset-image";
import { UI_ASSETS } from "@/lib/ui-assets";

export default async function SiteHeader() {
  const session = await getSession();
  const links = [
    { href: "/feed", label: "Feed" },
    { href: "/organizations", label: "Organizations" },
    ...(session?.role === UserRole.STUDENT
      ? [
          { href: "/access-requests", label: "My requests" },
          { href: "/access-requests/new", label: "Request access" },
        ]
      : []),
    ...(session?.role === UserRole.OSA_ADMIN
      ? [
          { href: "/admin/access-requests", label: "Requests" },
          { href: "/admin/reports", label: "Reports" },
          { href: "/admin", label: "Admin" },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <Link
          className="flex min-w-0 items-center gap-2 self-start rounded-md text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          href={session ? "/feed" : "/"}
        >
          <AssetImage
            alt=""
            className="h-9 w-9 shrink-0 rounded-lg"
            fallback="logo"
            filename={UI_ASSETS.logo}
          />
          <span className="truncate text-lg font-extrabold tracking-tight sm:text-xl">
            TigerOrgs
          </span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="-mx-1 flex min-w-0 items-center gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:justify-end lg:overflow-visible lg:pb-0"
        >
          {links.map((link) => (
            <Link
              className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-forest/5 hover:text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-forest"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
          {session ? (
            <Link
              className="shrink-0 rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              href="/account"
            >
              Account
            </Link>
          ) : (
            <>
              <Link
                className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
                href="/login"
              >
                Sign in
              </Link>
              <Link
                className="shrink-0 rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest/90"
                href="/register"
              >
                Join
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
