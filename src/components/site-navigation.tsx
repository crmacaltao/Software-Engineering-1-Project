"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UI_ASSETS } from "@/lib/ui-assets";
import AssetImage from "./asset-image";
import LogoutButton from "@/app/account/logout-button";

type SiteNavigationProps = {
  isSignedIn: boolean;
  isAdmin: boolean;
  managementLinks: { href: string; label: string }[];
};

const linkClass =
  "rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-forest/5 hover:text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-forest";

export default function SiteNavigation({
  isSignedIn,
  isAdmin,
  managementLinks,
}: SiteNavigationProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target) &&
        !buttonRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (pathname === "/login") {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3">
          <Link
            className="flex min-w-0 items-center gap-2 rounded-md text-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            href={isSignedIn ? "/feed" : "/"}
          >
            <AssetImage
              alt=""
              className="h-9 w-9 shrink-0 rounded-lg"
              fallback="logo"
              filename={UI_ASSETS.favicon512}
            />
            <span className="truncate text-lg font-extrabold tracking-tight sm:text-xl">
              TigerOrgs
            </span>
          </Link>
          {isSignedIn ? (
            <div className="order-3 flex basis-full items-center justify-between gap-2 md:order-none md:basis-auto md:justify-end">
              <nav
                aria-label="Main navigation"
                className="flex min-w-0 flex-wrap items-center gap-1"
              >
                <Link className={linkClass} href="/feed">
                  Feed
                </Link>
                <Link className={linkClass} href="/organizations">
                  Organizations
                </Link>
                {managementLinks.map((link) => (
                  <Link
                    className={linkClass}
                    href={link.href}
                    key={link.href}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
              <button
                aria-controls="site-menu"
                aria-expanded={isOpen}
                aria-label="Open menu"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-forest/20 text-forest hover:bg-forest/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                onClick={() => setIsOpen((open) => !open)}
                ref={buttonRef}
                type="button"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M4 6h16M4 12h16M4 18h16"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                  />
                </svg>
              </button>
            </div>
          ) : (
            <nav
              aria-label="Account navigation"
              className="flex items-center gap-2"
            >
              <Link className={linkClass} href="/login">
                Sign in
              </Link>
              <Link
                className="rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                href="/register"
              >
                Join
              </Link>
            </nav>
          )}
        </div>
      </div>
      {isSignedIn && (
        <div
          className={`site-menu-panel rounded-b-xl border border-forest/10 bg-white p-2 shadow-lg ${
            isOpen ? "block" : "hidden"
          }`}
          id="site-menu"
          ref={menuRef}
        >
          <nav aria-label="Account menu" className="flex flex-col">
            <Link
              className={linkClass}
              href="/account"
              onClick={() => setIsOpen(false)}
            >
              Account
            </Link>
            {isAdmin && (
              <>
                <Link
                  className={linkClass}
                  href="/admin"
                  onClick={() => setIsOpen(false)}
                >
                  Dashboard
                </Link>
                <Link
                  className={linkClass}
                  href="/admin/access-requests"
                  onClick={() => setIsOpen(false)}
                >
                  Requests
                </Link>
                <Link
                  className={linkClass}
                  href="/admin/reports"
                  onClick={() => setIsOpen(false)}
                >
                  Reports
                </Link>
              </>
            )}
          </nav>
          <div className="mt-2 border-t border-forest/10 px-2 pt-2">
            <LogoutButton menu />
          </div>
        </div>
      )}
    </header>
  );
}
