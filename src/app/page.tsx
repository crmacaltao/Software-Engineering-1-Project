import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8 sm:px-10">
      <header className="flex items-center justify-between border-b border-forest/10 pb-5">
        <Link href="/" className="text-xl font-bold tracking-tight text-forest">
          TigerOrgs
        </Link>
        <nav className="flex items-center gap-3">
          <Link
            href="/feed"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
          >
            Feed
          </Link>
          <Link
            href="/login"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-forest hover:bg-forest/5"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-forest/90"
          >
            Join TigerOrgs
          </Link>
        </nav>
      </header>

      <section className="grid flex-1 items-center gap-10 py-16 md:grid-cols-[1.2fr_0.8fr]">
        <div>
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-forest">
            Find your community
          </p>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-forest sm:text-6xl">
            Your campus life starts with{" "}
            <span className="text-[#b38600]">belonging.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            Explore student organizations, discover shared interests, and find
            new ways to get involved at NCF.
          </p>
          <Link
            className="mt-8 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white transition-colors hover:bg-forest/90"
            href="/organizations"
          >
            Explore organizations
          </Link>
        </div>

        <aside
          id="about"
          className="rounded-2xl border border-forest/10 bg-white p-7 shadow-sm"
        >
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            One campus, many communities
          </p>
          <p className="mt-3 text-5xl font-bold text-forest">46</p>
          <p className="mt-1 text-slate-600">student organizations to explore</p>
          <div className="mt-7 grid grid-cols-2 gap-3">
            {["Academic", "Cultural", "Sports", "Civic"].map((category) => (
              <div
                key={category}
                className="rounded-lg bg-[#f7f8f5] px-4 py-3 text-sm font-medium text-forest"
              >
                {category}
              </div>
            ))}
          </div>
        </aside>
      </section>
    </main>
  );
}
