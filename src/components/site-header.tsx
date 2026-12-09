import { UserRole } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import SiteNavigation from "./site-navigation";

export default async function SiteHeader() {
  const session = await getSession();
  if (!session) {
    return null;
  }

  const accesses =
    session.role === UserRole.STUDENT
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
    <SiteNavigation
      isAdmin={session.role === UserRole.OSA_ADMIN}
      managementLinks={managementLinks}
    />
  );
}
