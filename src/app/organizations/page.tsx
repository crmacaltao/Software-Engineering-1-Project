import Link from "next/link";
import { Prisma } from "@prisma/client";
import AssetImage from "@/components/asset-image";
import { requirePageUser } from "@/lib/auth/require-page-user";
import { publicOrganizationWhere } from "@/lib/organization-management";
import { prisma } from "@/lib/prisma";
import { getOrganizationAsset, UI_ASSETS } from "@/lib/ui-assets";

const PAGE_SIZE = 12;

type DirectorySearchParams = {
  search?: string | string[];
  category?: string | string[];
  college?: string | string[];
  page?: string | string[];
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function positiveInteger(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function pageHref(
  page: number,
  filters: { search: string; category: string; college: string },
) {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.category) params.set("category", filters.category);
  if (filters.college) params.set("college", filters.college);
  params.set("page", String(page));
  return `/organizations?${params.toString()}`;
}

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<DirectorySearchParams>;
}) {
  const params = await searchParams;
  const search = (firstValue(params.search) ?? "").trim().slice(0, 100);
  const requestedCategory = firstValue(params.category);
  const requestedCollege = firstValue(params.college);
  const requestedPage = positiveInteger(firstValue(params.page)) ?? 1;
  const categoryId = positiveInteger(requestedCategory);
  const collegeId = positiveInteger(requestedCollege);
  const returnParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const first = firstValue(value);
    if (first) returnParams.set(key, first);
  }
  const returnQuery = returnParams.toString();
  const returnPath = returnQuery ? `/organizations?${returnQuery}` : "/organizations";
  await requirePageUser(returnPath);

  const where: Prisma.OrganizationWhereInput = {
    ...publicOrganizationWhere(),
    ...(search
      ? {
          org_name: {
            contains: search,
            mode: "insensitive",
          },
        }
      : {}),
    ...(categoryId ? { category_id: categoryId } : {}),
    ...(collegeId ? { college_id: collegeId } : {}),
  };

  const [categories, colleges, total] = await Promise.all([
    prisma.category.findMany({
      orderBy: { category_name: "asc" },
      select: { category_id: true, category_name: true },
    }),
    prisma.college.findMany({
      orderBy: { college_name: "asc" },
      select: { college_id: true, college_name: true },
    }),
    prisma.organization.count({ where }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const organizations = await prisma.organization.findMany({
    where,
    orderBy: { org_name: "asc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { category: true, college: true },
  });

  const filters = {
    search,
    category: requestedCategory ?? "",
    college: requestedCollege ?? "",
  };
  const firstResult = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastResult = Math.min(page * PAGE_SIZE, total);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <section className="py-9">
        <p className="text-sm font-semibold uppercase tracking-wide text-forest">
          Browse organizations
        </p>
        <h1 className="mt-2 text-3xl font-bold text-forest sm:text-4xl">
          Student organizations
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Browse active organizations across Naga College Foundation.
        </p>
      </section>

      <form
        action="/organizations"
        className="grid gap-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto]"
        method="get"
      >
        <label className="text-sm font-medium text-slate-700">
          Search by name
          <input
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
            defaultValue={search}
            maxLength={100}
            name="search"
            placeholder="Search organizations"
            type="search"
          />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Category
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
            defaultValue={categoryId ? String(categoryId) : ""}
            name="category"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.category_id} value={category.category_id}>
                {category.category_name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          College
          <select
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20"
            defaultValue={collegeId ? String(collegeId) : ""}
            name="college"
          >
            <option value="">All colleges</option>
            {colleges.map((college) => (
              <option key={college.college_id} value={college.college_id}>
                {college.college_name}
              </option>
            ))}
          </select>
        </label>
        <button
          className="self-end rounded-lg bg-forest px-5 py-2.5 font-semibold text-white hover:bg-forest/90"
          type="submit"
        >
          Search
        </button>
        <Link
          className="self-end rounded-lg border border-forest/20 px-5 py-2.5 text-center font-semibold text-forest hover:bg-forest/5"
          href="/organizations"
        >
          Clear
        </Link>
      </form>

      <section className="mt-7" aria-live="polite">
        {organizations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-14 text-center">
            <AssetImage
              alt=""
              className="mx-auto mb-4 h-32 w-40"
              filename={UI_ASSETS.emptySearch}
            />
            <h2 className="text-xl font-semibold text-forest">
              No organizations found
            </h2>
            <p className="mt-2 text-slate-600">
              Try a different name or change your filters.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
              <p>
                Showing {firstResult}–{lastResult} of {total} organizations
              </p>
              <p>
                Page {page} of {pageCount}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {organizations.map((organization) => (
                <Link
                  key={organization.org_id}
                  className="group rounded-2xl border border-forest/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-forest/30 hover:shadow-md"
                  href={`/organizations/${organization.org_id}`}
                >
                  <AssetImage
                    alt={`${organization.org_name} organization`}
                    className="mb-4 aspect-[16/9] w-full rounded-xl"
                    fallback="cover"
                    filename={getOrganizationAsset(organization.org_name)}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                  <p className="text-xs font-semibold uppercase tracking-wide text-forest">
                    {organization.category.category_name}
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900 group-hover:text-forest">
                    {organization.org_name}
                  </h2>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                    {organization.description?.trim() || "No description yet"}
                  </p>
                  <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-500">
                    {organization.college.college_name}
                  </p>
                </Link>
              ))}
            </div>
            <nav
              aria-label="Organization pages"
              className="mt-8 flex items-center justify-between"
            >
              {page > 1 ? (
                <Link
                  className="rounded-lg border border-forest/20 px-4 py-2 font-semibold text-forest hover:bg-forest/5"
                  href={pageHref(page - 1, filters)}
                >
                  Previous
                </Link>
              ) : (
                <span />
              )}
              {page < pageCount ? (
                <Link
                  className="rounded-lg border border-forest/20 px-4 py-2 font-semibold text-forest hover:bg-forest/5"
                  href={pageHref(page + 1, filters)}
                >
                  Next
                </Link>
              ) : (
                <span />
              )}
            </nav>
          </>
        )}
      </section>
    </main>
  );
}
