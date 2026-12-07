import bcrypt from "bcrypt";
import {
  OrganizationStatus,
  PrismaClient,
  UserRole,
} from "@prisma/client";

const prisma = new PrismaClient();

const colleges = ["CCS", "CBM", "COE", "CCJE", "CTED", "BSHM"];
const categories = [
  "Academic",
  "Cultural",
  "Sports",
  "Religious",
  "Civic",
  "Special Interest",
];

const organizations = [
  {
    org_name: "NCF Computing Society",
    description: "A student community for technology and computing interests.",
    contact_email: "computing@example.org",
    contact_number: "000-000-0001",
    category_name: "Academic",
    college_name: "CCS",
  },
  {
    org_name: "Junior Business Leaders",
    description: "A community for business learning and leadership.",
    contact_email: "business@example.org",
    contact_number: "000-000-0002",
    category_name: "Academic",
    college_name: "CBM",
  },
  {
    org_name: "Future Educators Circle",
    description: "A peer group for students interested in education.",
    contact_email: "educators@example.org",
    contact_number: "000-000-0003",
    category_name: "Academic",
    college_name: "CTED",
  },
  {
    org_name: "Campus Cultural Collective",
    description: "A student group celebrating culture through campus events.",
    contact_email: "culture@example.org",
    contact_number: "000-000-0004",
    category_name: "Cultural",
    college_name: "COE",
  },
  {
    org_name: "Tigers Athletic Association",
    description: "A student community for sports and recreation.",
    contact_email: "athletics@example.org",
    contact_number: "000-000-0005",
    category_name: "Sports",
    college_name: "COE",
  },
  {
    org_name: "Campus Ministry Fellowship",
    description: "A student-led community for faith and service.",
    contact_email: "ministry@example.org",
    contact_number: "000-000-0006",
    category_name: "Religious",
    college_name: "BSHM",
  },
  {
    org_name: "Community Service Volunteers",
    description: "Students organizing volunteer and civic activities.",
    contact_email: "volunteers@example.org",
    contact_number: "000-000-0007",
    category_name: "Civic",
    college_name: "CCJE",
  },
  {
    org_name: "Photography and Arts Society",
    description: "A place for students to explore photography and the arts.",
    contact_email: "arts@example.org",
    contact_number: "000-000-0008",
    category_name: "Special Interest",
    college_name: "CCS",
  },
];

const blockedWordPlaceholders = [
  "PLACEHOLDER_ENGLISH",
  "PLACEHOLDER_FILIPINO",
  "PLACEHOLDER_BIKOL",
];

async function main() {
  const adminEmail = process.env.OSA_ADMIN_EMAIL;
  const adminPassword = process.env.OSA_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "Set OSA_ADMIN_EMAIL and OSA_ADMIN_PASSWORD before running the seed.",
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      password_hash: passwordHash,
      role: UserRole.OSA_ADMIN,
      email_verified: true,
      verification_token: "",
      token_expires_at: new Date(0),
    },
    create: {
      email: adminEmail,
      password_hash: passwordHash,
      first_name: "OSA",
      last_name: "Admin",
      department: "OSA",
      role: UserRole.OSA_ADMIN,
      email_verified: true,
      verification_token: "",
      token_expires_at: new Date(0),
    },
  });

  for (const college_name of colleges) {
    await prisma.college.upsert({
      where: { college_name },
      update: {},
      create: { college_name },
    });
  }

  for (const category_name of categories) {
    await prisma.category.upsert({
      where: { category_name },
      update: {},
      create: { category_name },
    });
  }

  for (const organization of organizations) {
    const category = await prisma.category.findUniqueOrThrow({
      where: { category_name: organization.category_name },
    });
    const college = await prisma.college.findUniqueOrThrow({
      where: { college_name: organization.college_name },
    });

    await prisma.organization.upsert({
      where: { org_name: organization.org_name },
      update: {
        description: organization.description,
        contact_email: organization.contact_email,
        contact_number: organization.contact_number,
        category_id: category.category_id,
        college_id: college.college_id,
        status: OrganizationStatus.ACTIVE,
      },
      create: {
        org_name: organization.org_name,
        description: organization.description,
        contact_email: organization.contact_email,
        contact_number: organization.contact_number,
        category_id: category.category_id,
        college_id: college.college_id,
        status: OrganizationStatus.ACTIVE,
      },
    });
  }

  for (const word of blockedWordPlaceholders) {
    await prisma.blockedWord.upsert({
      where: { word },
      update: { added_by: admin.user_id },
      create: { word, added_by: admin.user_id },
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
