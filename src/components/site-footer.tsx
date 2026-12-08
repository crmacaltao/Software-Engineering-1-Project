import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-forest/10 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <span className="font-semibold text-forest">TigerOrgs</span>
          {" · "}Naga College Foundation student organizations
        </p>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link className="hover:text-forest hover:underline" href="/organizations">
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
