"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AssetImage from "./asset-image";
import { UI_ASSETS } from "@/lib/ui-assets";

export default function SiteFooter() {
  const pathname = usePathname();

  if (pathname === "/login") {
    return null;
  }

  return (
    <footer className="mt-auto border-t border-forest/10 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <AssetImage
            alt="Seal of Naga College Foundation"
            className="h-11 w-11 shrink-0 rounded-full"
            filename={UI_ASSETS.ncfSeal}
            fit="contain"
          />
          <div>
            <p className="font-semibold text-forest">
              Naga College Foundation, Inc.
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              <AssetImage
                alt=""
                className="h-5 w-5 rounded"
                fallback="logo"
                filename={UI_ASSETS.favicon512}
              />
              <p>
                <span className="font-semibold text-forest">TigerOrgs</span>
                {" · "}Student organizations
              </p>
            </div>
          </div>
        </div>
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-x-5 gap-y-2"
        >
          <Link
            className="hover:text-forest hover:underline"
            href="/organizations"
          >
            Organizations
          </Link>
          <Link className="hover:text-forest hover:underline" href="/feed">
            Campus feed
          </Link>
          <Link className="hover:text-forest hover:underline" href="/account">
            Account
          </Link>
        </nav>
      </div>
    </footer>
  );
}
