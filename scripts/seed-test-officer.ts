import bcrypt from "bcrypt";
import {
  AccessRequestStatus,
  OrganizationStatus,
  Prisma,
  PrismaClient,
  UserRole,
} from "@prisma/client";

class SeedConfigurationError extends Error {}

function getTestOfficerConfig() {
  const rawEmail = process.env.TEST_OFFICER_EMAIL?.trim();
  const password = process.env.TEST_OFFICER_PASSWORD;
  const organizationName = process.env.TEST_OFFICER_ORG?.trim();

  if (!rawEmail) {
    throw new SeedConfigurationError(
      "Set TEST_OFFICER_EMAIL to the test student's school email.",
    );
  }
  const email = rawEmail.toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@]+@gbox\.ncf\.edu\.ph$/.test(email)
  ) {
    throw new SeedConfigurationError(
      "TEST_OFFICER_EMAIL must end with @gbox.ncf.edu.ph.",
    );
  }
  if (!password) {
    throw new SeedConfigurationError("Set TEST_OFFICER_PASSWORD.");
  }
  if (password.length < 12) {
    throw new SeedConfigurationError(
      "TEST_OFFICER_PASSWORD must be at least 12 characters long.",
    );
  }
  if (!organizationName) {
    throw new SeedConfigurationError(
      "Set TEST_OFFICER_ORG to the exact name of an existing organization.",
    );
  }

  return { email, password, organizationName };
}

async function main() {
  const config = getTestOfficerConfig();
  const prisma = new PrismaClient();

  try {
    const seededAccount = await prisma.$transaction(
      async (transaction) => {
        const organization = await transaction.organization.findUnique({
          where: { org_name: config.organizationName },
          select: { org_id: true, org_name: true, status: true },
        });

        if (!organization) {
          throw new SeedConfigurationError(
            `Organization "${config.organizationName}" does not exist.`,
          );
        }
        if (organization.status !== OrganizationStatus.ACTIVE) {
          throw new SeedConfigurationError(
            `Organization "${organization.org_name}" is not active. Activate it before seeding an officer.`,
          );
        }

        const existingUser = await transaction.user.findUnique({
          where: { email: config.email },
          select: { user_id: true, role: true, password_hash: true },
        });
        if (existingUser && existingUser.role !== UserRole.STUDENT) {
          throw new SeedConfigurationError(
            "TEST_OFFICER_EMAIL is already assigned to a non-student account.",
          );
        }

        const testSchoolIdOwner = await transaction.user.findUnique({
          where: { school_id: "TEST-0001" },
          select: { user_id: true },
        });
        if (
          testSchoolIdOwner &&
          testSchoolIdOwner.user_id !== existingUser?.user_id
        ) {
          throw new SeedConfigurationError(
            'School ID "TEST-0001" is already assigned to another account.',
          );
        }

        const passwordHash =
          existingUser &&
          (await bcrypt.compare(config.password, existingUser.password_hash))
          ? existingUser.password_hash
          : await bcrypt.hash(config.password, 12);
        const userData = {
          school_id: "TEST-0001",
          password_hash: passwordHash,
          first_name: "Test",
          last_name: "Officer",
          department: "CCS",
          role: UserRole.STUDENT,
          email_verified: true,
          verification_token: "",
          token_expires_at: new Date(0),
        };

        const user = existingUser
          ? await transaction.user.update({
              where: { user_id: existingUser.user_id },
              data: userData,
              select: { user_id: true, email: true },
            })
          : await transaction.user.create({
              data: { email: config.email, ...userData },
              select: { user_id: true, email: true },
            });

        let accessRequest = await transaction.accessRequest.findFirst({
          where: {
            user_id: user.user_id,
            org_id: organization.org_id,
            status: AccessRequestStatus.APPROVED,
          },
          orderBy: [{ submitted_at: "desc" }, { request_id: "desc" }],
          select: { request_id: true },
        });

        if (!accessRequest) {
          const pendingRequest = await transaction.accessRequest.findFirst({
            where: {
              user_id: user.user_id,
              org_id: organization.org_id,
              status: AccessRequestStatus.PENDING,
            },
            orderBy: [{ submitted_at: "desc" }, { request_id: "desc" }],
            select: { request_id: true },
          });
          const reviewedAt = new Date();
          accessRequest = pendingRequest
            ? await transaction.accessRequest.update({
                where: { request_id: pendingRequest.request_id },
                data: {
                  status: AccessRequestStatus.APPROVED,
                  reviewed_at: reviewedAt,
                  remarks: "Test officer account.",
                },
                select: { request_id: true },
              })
            : await transaction.accessRequest.create({
                data: {
                  user_id: user.user_id,
                  org_id: organization.org_id,
                  status: AccessRequestStatus.APPROVED,
                  reviewed_at: reviewedAt,
                  remarks: "Test officer account.",
                },
                select: { request_id: true },
              });
        }

        await transaction.orgAccess.upsert({
          where: {
            user_id_org_id: {
              user_id: user.user_id,
              org_id: organization.org_id,
            },
          },
          create: {
            user_id: user.user_id,
            org_id: organization.org_id,
            request_id: accessRequest.request_id,
            position: null,
            status: "APPROVED",
          },
          update: {
            request_id: accessRequest.request_id,
            position: null,
            status: "APPROVED",
          },
        });

        return { email: user.email, organizationName: organization.org_name };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    console.log(`Email: ${seededAccount.email}`);
    console.log(`Organization: ${seededAccount.organizationName}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  if (error instanceof SeedConfigurationError) {
    console.error(error.message);
  } else if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    console.error(
      'The test email or school ID "TEST-0001" conflicts with an existing account. No unrelated records were changed.',
    );
  } else if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  ) {
    console.error(
      "A concurrent database change prevented seeding. Run the command again.",
    );
  } else {
    console.error(
      "Could not seed the test officer. Check the database connection and migration state.",
    );
  }
  process.exitCode = 1;
});
