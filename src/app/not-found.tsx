import Link from "next/link";
import AssetImage from "@/components/asset-image";
import { UI_ASSETS } from "@/lib/ui-assets";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-12 text-center sm:px-6 sm:py-16">
      <AssetImage
        alt="Page not found"
        className="mb-5 aspect-square w-48"
        filename={UI_ASSETS.error404}
      />
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-forest">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold text-forest">
        We couldn’t find that page
      </h1>
      <p className="mt-3 leading-7 text-slate-600">
        The page may have moved or the address may be incorrect.
      </p>
      <Link
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
        href="/login"
      >
        Go to sign in
      </Link>
    </main>
  );
}
