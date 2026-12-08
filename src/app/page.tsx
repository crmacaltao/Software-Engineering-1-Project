import Link from "next/link";
import AssetImage from "@/components/asset-image";
import { UI_ASSETS } from "@/lib/ui-assets";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-14">
      <section className="grid items-center gap-8 md:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="py-6 md:py-10">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-forest">
            Find your community
          </p>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-forest sm:text-5xl lg:text-6xl">
            Your campus life starts with{" "}
            <span className="text-[#b38600]">belonging.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Explore student organizations, discover shared interests, and find
            new ways to get involved at NCF.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              className="inline-flex min-h-11 items-center rounded-lg bg-forest px-5 py-3 font-semibold text-white transition-colors hover:bg-forest/90"
              href="/organizations"
            >
              Explore organizations
            </Link>
            <Link
              className="inline-flex min-h-11 items-center rounded-lg border border-forest/20 bg-white px-5 py-3 font-semibold text-forest transition-colors hover:bg-forest/5"
              href="/feed"
            >
              See campus updates
            </Link>
          </div>
        </div>

        <div className="relative">
          <AssetImage
            alt="Students connecting on campus"
            className="aspect-[4/3] w-full rounded-3xl shadow-lg"
            fallback="cover"
            filename={UI_ASSETS.hero}
            sizes="(max-width: 768px) 100vw, 50vw"
          />
          <aside className="absolute -bottom-4 left-3 right-3 rounded-2xl border border-forest/10 bg-white/95 p-4 shadow-lg backdrop-blur sm:-bottom-5 sm:left-6 sm:right-6 sm:p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              One campus, many communities
            </p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-4xl font-bold text-forest sm:text-5xl">46</p>
                <p className="text-sm text-slate-600">
                  student organizations to explore
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {["Academic", "Cultural", "Sports", "Civic"].map((category) => (
                  <span
                    className="rounded-full bg-forest/5 px-3 py-1.5 text-xs font-semibold text-forest sm:text-sm"
                    key={category}
                  >
                    {category}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
