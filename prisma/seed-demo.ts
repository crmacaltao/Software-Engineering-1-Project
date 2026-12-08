import bcrypt from "bcrypt";
import {
  AccessRequestStatus,
  ContentStatus,
  OrganizationStatus,
  PrismaClient,
  ReportStatus,
  UserRole,
} from "@prisma/client";

const prisma = new PrismaClient();

const DEMO_ACCOUNTS = [
  {
    email: "demo-admin@gbox.ncf.edu.ph",
    password: "TigerOrgs-Demo-Admin-2026!",
    schoolId: null,
    firstName: "Demo",
    lastName: "Administrator",
    department: "OSA",
    role: UserRole.OSA_ADMIN,
  },
  {
    email: "demo.student1@gbox.ncf.edu.ph",
    password: "TigerOrgs-Demo-Student-1!",
    schoolId: "DEMO-STU-001",
    firstName: "Alex",
    lastName: "Rivera",
    department: "CCS",
    role: UserRole.STUDENT,
  },
  {
    email: "demo.student2@gbox.ncf.edu.ph",
    password: "TigerOrgs-Demo-Student-2!",
    schoolId: "DEMO-STU-002",
    firstName: "Jamie",
    lastName: "Santos",
    department: "CBM",
    role: UserRole.STUDENT,
  },
  {
    email: "demo.student3@gbox.ncf.edu.ph",
    password: "TigerOrgs-Demo-Student-3!",
    schoolId: "DEMO-STU-003",
    firstName: "Sam",
    lastName: "Reyes",
    department: "CTED",
    role: UserRole.STUDENT,
  },
] as const;

const DEMO_ORGANIZATIONS = [
  {
    name: "NCF Computing Society",
    description: "A student community for technology and computing interests.",
    email: "computing@example.org",
    phone: "000-000-0001",
    category: "Academic",
    college: "CCS",
  },
  {
    name: "Junior Business Leaders",
    description: "A community for business learning and leadership.",
    email: "business@example.org",
    phone: "000-000-0002",
    category: "Academic",
    college: "CBM",
  },
  {
    name: "Future Educators Circle",
    description: "A peer group for students interested in education.",
    email: "educators@example.org",
    phone: "000-000-0003",
    category: "Academic",
    college: "CTED",
  },
  {
    name: "Campus Cultural Collective",
    description: "A student group celebrating culture through campus events.",
    email: "culture@example.org",
    phone: "000-000-0004",
    category: "Cultural",
    college: "COE",
  },
  {
    name: "Tigers Athletic Association",
    description: "A student community for sports and recreation.",
    email: "athletics@example.org",
    phone: "000-000-0005",
    category: "Sports",
    college: "COE",
  },
] as const;

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The demo seed cannot run with NODE_ENV=production.");
  }

  const users = await Promise.all(
    DEMO_ACCOUNTS.map(async (account) => {
      const password_hash = await bcrypt.hash(account.password, 12);
      return prisma.user.upsert({
        where: { email: account.email },
        create: {
          email: account.email,
          school_id: account.schoolId,
          password_hash,
          first_name: account.firstName,
          last_name: account.lastName,
          department: account.department,
          role: account.role,
          email_verified: true,
          verification_token: "",
          token_expires_at: new Date(0),
        },
        update: {
          school_id: account.schoolId,
          password_hash,
          first_name: account.firstName,
          last_name: account.lastName,
          department: account.department,
          role: account.role,
          email_verified: true,
          verification_token: "",
          token_expires_at: new Date(0),
        },
      });
    }),
  );
  const [admin, officer, pendingStudent, reporter] = users;

  const organizations: Array<{ org_id: number }> = [];
  for (const item of DEMO_ORGANIZATIONS) {
    const category = await prisma.category.upsert({
      where: { category_name: item.category },
      create: { category_name: item.category },
      update: {},
    });
    const college = await prisma.college.upsert({
      where: { college_name: item.college },
      create: { college_name: item.college },
      update: {},
    });
    const organization = await prisma.organization.upsert({
      where: { org_name: item.name },
      create: {
        org_name: item.name,
        description: item.description,
        contact_email: item.email,
        contact_number: item.phone,
        category_id: category.category_id,
        college_id: college.college_id,
        status: OrganizationStatus.ACTIVE,
      },
      update: {
        description: item.description,
        contact_email: item.email,
        contact_number: item.phone,
        category_id: category.category_id,
        college_id: college.college_id,
        status: OrganizationStatus.ACTIVE,
      },
    });
    organizations.push(organization);
  }

  const approvedRequest =
    (await prisma.accessRequest.findFirst({
      where: {
        user_id: officer.user_id,
        org_id: organizations[0].org_id,
        status: AccessRequestStatus.APPROVED,
      },
      orderBy: { request_id: "asc" },
    })) ??
    (await prisma.accessRequest.create({
      data: {
        user_id: officer.user_id,
        org_id: organizations[0].org_id,
        position: "Systems Officer",
        justification: "Demo access for the organization officer account.",
        status: AccessRequestStatus.APPROVED,
        reviewed_by: admin.user_id,
        reviewed_at: new Date(),
        remarks: "Approved demo request.",
      },
    }));

  await prisma.orgAccess.upsert({
    where: {
      user_id_org_id: {
        user_id: officer.user_id,
        org_id: organizations[0].org_id,
      },
    },
    create: {
      user_id: officer.user_id,
      org_id: organizations[0].org_id,
      request_id: approvedRequest.request_id,
      position: approvedRequest.position,
      status: "APPROVED",
    },
    update: {
      request_id: approvedRequest.request_id,
      position: approvedRequest.position,
      status: "APPROVED",
    },
  });

  const pendingRequest = await prisma.accessRequest.findFirst({
    where: {
      user_id: pendingStudent.user_id,
      org_id: organizations[2].org_id,
      status: AccessRequestStatus.PENDING,
    },
  });
  if (!pendingRequest) {
    await prisma.accessRequest.create({
      data: {
        user_id: pendingStudent.user_id,
        org_id: organizations[2].org_id,
        position: "Events Assistant",
        justification: "I would like to help organize student activities.",
        status: AccessRequestStatus.PENDING,
      },
    });
  }

  const postSamples = [
    "Welcome to the NCF Computing Society demo feed.",
    "Business Leaders are planning a campus workshop.",
    "Future Educators shared a new study-circle schedule.",
    "The Cultural Collective invites students to its showcase.",
    "Tigers Athletic Association posted this week's practice times.",
  ];
  const posts: Array<{ post_id: number }> = [];
  for (const [index, content] of postSamples.entries()) {
    const demoContent = `[DEMO POST ${index + 1}] ${content}`;
    const existing = await prisma.post.findFirst({
      where: { content: demoContent, org_id: organizations[index].org_id },
    });
    const data = {
      org_id: organizations[index].org_id,
      author_id: officer.user_id,
      content: demoContent,
      post_type: "Announcement",
      status: ContentStatus.VISIBLE,
      deleted_at: null,
    };
    const post = existing
      ? await prisma.post.update({
          where: { post_id: existing.post_id },
          data,
        })
      : await prisma.post.create({ data });
    posts.push(post);
  }

  const commentSamples = [
    { postIndex: 0, authorIndex: 1, content: "Looking forward to this!" },
    { postIndex: 0, authorIndex: 2, content: "Thanks for sharing the update." },
    { postIndex: 1, authorIndex: 0, content: "I can help with setup." },
    { postIndex: 1, authorIndex: 2, content: "Please share the registration link." },
    { postIndex: 2, authorIndex: 0, content: "The schedule works for me." },
    { postIndex: 2, authorIndex: 1, content: "I will bring my notes." },
    { postIndex: 3, authorIndex: 2, content: "Excited to attend." },
    { postIndex: 4, authorIndex: 1, content: "See you at practice." },
  ];
  const comments: Array<{ comment_id: number }> = [];
  for (const [index, item] of commentSamples.entries()) {
    const content = `[DEMO COMMENT ${index + 1}] ${item.content}`;
    const author = users[item.authorIndex];
    const existing = await prisma.comment.findFirst({
      where: {
        post_id: posts[item.postIndex].post_id,
        user_id: author.user_id,
        content,
      },
    });
    const data = {
      post_id: posts[item.postIndex].post_id,
      user_id: author.user_id,
      content,
      status: ContentStatus.VISIBLE,
      deleted_at: null,
    };
    const comment = existing
      ? await prisma.comment.update({
          where: { comment_id: existing.comment_id },
          data,
        })
      : await prisma.comment.create({ data });
    comments.push(comment);
  }

  const reportSamples = [
    {
      note: "Demo report case one: review the sample post.",
      reason: "SPAM",
      post_id: posts[4].post_id,
      comment_id: null,
    },
    {
      note: "Demo report case two: review the sample comment.",
      reason: "OTHER",
      post_id: null,
      comment_id: comments[6].comment_id,
    },
  ];
  for (const sample of reportSamples) {
    const existing = await prisma.report.findFirst({
      where: {
        reporter_id: reporter.user_id,
        note: sample.note,
      },
    });
    const data = {
      reporter_id: reporter.user_id,
      post_id: sample.post_id,
      comment_id: sample.comment_id,
      reason: sample.reason,
      note: sample.note,
      status: ReportStatus.PENDING,
      reviewed_by: null,
      reviewed_at: null,
    };
    if (existing) {
      await prisma.report.update({
        where: { report_id: existing.report_id },
        data,
      });
    } else {
      await prisma.report.create({ data });
    }
  }

  console.log("Demo accounts (development/test databases only):");
  for (const account of DEMO_ACCOUNTS) {
    console.log(`  ${account.email} | ${account.password}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error("Demo seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
