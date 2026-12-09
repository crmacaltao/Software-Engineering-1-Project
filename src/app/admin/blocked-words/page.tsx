import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import BlockedWordManager from "../blocked-word-manager";

export default async function AdminBlockedWordsPage() {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) {
      redirect("/login");
    }
    if (error instanceof AuthorizationError && error.statusCode === 403) {
      return (
        <main className="mx-auto w-full max-w-xl px-4 py-10 sm:px-6">
          <section className="rounded-2xl border border-forest/10 bg-white p-7 text-center shadow-sm">
            <h1 className="text-2xl font-bold text-forest">Access denied</h1>
            <p className="mt-2 text-slate-600">
              This page is available to OSA administrators only.
            </p>
            <Link
              className="mt-6 inline-flex rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90"
              href="/admin"
            >
              Back to dashboard
            </Link>
          </section>
        </main>
      );
    }
    throw error;
  }

  const words = await prisma.blockedWord.findMany({
    orderBy: { word: "asc" },
    include: {
      user: { select: { first_name: true, last_name: true } },
    },
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        className="text-sm font-semibold text-forest hover:underline"
        href="/admin"
      >
        ← Back to dashboard
      </Link>
      <section className="mt-6">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          OSA administration
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Manage blocked words
        </h1>
        <p className="mt-2 text-slate-600">
          Manage words checked against new posts and comments.
        </p>
        <BlockedWordManager
          words={words.map((item) => ({
            word_id: item.word_id,
            word: item.word,
            added_by: `${item.user.first_name} ${item.user.last_name}`,
            created_at: item.created_at.toLocaleString(),
          }))}
        />
      </section>
    </main>
  );
}
