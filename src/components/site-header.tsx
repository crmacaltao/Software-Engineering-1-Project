import { UserRole } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SiteNavigation from "./site-navigation";

export default async function SiteHeader() {
  const session = await getSession();
  const accesses =
    session?.role === UserRole.STUDENT
      ? await prisma.orgAccess.findMany({
          where: { user_id: session.userId, status: "APPROVED" },
          select: {
            organization: {
              select: { org_id: true, org_name: true },
            },
          },
        })
      : [];
  const managementLinks = accesses
    .map(({ organization }) => ({
      href: `/organizations/${organization.org_id}/manage`,
      label:
        accesses.length === 1
          ? "Manage organization"
          : `Manage ${organization.org_name}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <header className="sticky top-0 z-40 border-b border-forest/10 bg-white/95 shadow-sm backdrop-blur">
      <SiteNavigation
        isAdmin={session?.role === UserRole.OSA_ADMIN}
        isSignedIn={Boolean(session)}
        managementLinks={managementLinks}
      />
    </header>
  );
}
