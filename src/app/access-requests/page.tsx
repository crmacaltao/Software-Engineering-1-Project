import Link from "next/link";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { AccessRequestHistory } from "./request-sections";

export default async function MyAccessRequestsPage() {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) {
      redirect("/login");
    }
    throw error;
  }

  if (user.role !== UserRole.STUDENT) {
    redirect("/admin/access-requests");
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex justify-end">
        <Link
          href="/access-requests/new"
          className="rounded-lg bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest/90"
        >
          New request
        </Link>
      </div>
      <section className="mt-8">
        <AccessRequestHistory userId={user.user_id} showNewRequestLink />
      </section>
    </main>
  );
}
