import assert from "node:assert/strict";
import test from "node:test";
import { OrganizationStatus, Prisma, UserRole } from "@prisma/client";
import {
  deleteOrganizationRecords,
  hasActiveOfficerAccess,
  publicOrganizationWhere,
  type OrganizationDeletionClient,
} from "./organization-management";

test("deactivated organizations are hidden from non-admin queries", () => {
  const where = publicOrganizationWhere();
  const organizations = [
    { org_id: 1, status: OrganizationStatus.ACTIVE },
    { org_id: 2, status: OrganizationStatus.INACTIVE },
  ];
  const visible = organizations.filter(
    (organization) => organization.status === where.status,
  );

  assert.deepEqual(visible.map((organization) => organization.org_id), [1]);
});

test("a removed officer cannot pass officer authorization", () => {
  assert.equal(
    hasActiveOfficerAccess(
      UserRole.STUDENT,
      null,
      OrganizationStatus.ACTIVE,
    ),
    false,
  );
  assert.equal(
    hasActiveOfficerAccess(
      UserRole.STUDENT,
      "APPROVED",
      OrganizationStatus.INACTIVE,
    ),
    false,
  );
  assert.equal(
    hasActiveOfficerAccess(
      UserRole.STUDENT,
      "APPROVED",
      OrganizationStatus.ACTIVE,
    ),
    true,
  );
});

test("organization deletion removes its posts and comments but leaves reports", async () => {
  const organizationId = 12;
  const posts = [
    {
      post_id: 3,
      org_id: organizationId,
      content: "Organization announcement",
      post_type: "General",
      author: { first_name: "Ari", last_name: "Student" },
      organization: { org_id: organizationId, org_name: "Tiger Society" },
    },
  ];
  const comments = [
    {
      comment_id: 8,
      post_id: 3,
      content: "Thanks!",
      user: { first_name: "Sam", last_name: "Student" },
      post: {
        content: "Organization announcement",
        post_type: "General",
        organization: { org_id: organizationId, org_name: "Tiger Society" },
      },
    },
  ];
  const accessRecords = [{ user_id: 2, org_id: organizationId }];
  const requests = [{ request_id: 4, org_id: organizationId }];
  const organizations = [{ org_id: organizationId }];
  const reports: Array<{
    report_id: number;
    post_id: number | null;
    comment_id: number | null;
    reported_content_snapshot: Prisma.InputJsonObject | null;
  }> = [
    {
      report_id: 6,
      post_id: 3,
      comment_id: null,
      reported_content_snapshot: null,
    },
    {
      report_id: 7,
      post_id: null,
      comment_id: 8,
      reported_content_snapshot: null,
    },
  ];

  const transaction: OrganizationDeletionClient = {
    comment: {
      async findMany() {
        return comments.map((comment) => ({
          comment_id: comment.comment_id,
          content: comment.content,
          user: comment.user,
          post: comment.post,
        }));
      },
      async deleteMany({ where }) {
        const organizationPostIds = new Set(
          posts
            .filter((post) => post.org_id === where.post.org_id)
            .map((post) => post.post_id),
        );
        const remaining = comments.filter(
          (comment) => !organizationPostIds.has(comment.post_id),
        );
        const count = comments.length - remaining.length;
        comments.splice(0, comments.length, ...remaining);
        return { count };
      },
    },
    orgAccess: {
      async deleteMany({ where }) {
        const remaining = accessRecords.filter(
          (record) => record.org_id !== where.org_id,
        );
        const count = accessRecords.length - remaining.length;
        accessRecords.splice(0, accessRecords.length, ...remaining);
        return { count };
      },
    },
    accessRequest: {
      async deleteMany({ where }) {
        const remaining = requests.filter(
          (request) => request.org_id !== where.org_id,
        );
        const count = requests.length - remaining.length;
        requests.splice(0, requests.length, ...remaining);
        return { count };
      },
    },
    post: {
      async findMany() {
        return posts;
      },
      async deleteMany({ where }) {
        const remaining = posts.filter(
          (post) => post.org_id !== where.org_id,
        );
        const count = posts.length - remaining.length;
        posts.splice(0, posts.length, ...remaining);
        return { count };
      },
    },
    report: {
      async findMany() {
        return reports;
      },
      async update({ where, data }) {
        const report = reports.find(
          (item) => item.report_id === where.report_id,
        );
        if (report) {
          report.reported_content_snapshot =
            data.reported_content_snapshot;
        }
        return report;
      },
    },
    organization: {
      async delete({ where }) {
        const index = organizations.findIndex(
          (organization) => organization.org_id === where.org_id,
        );
        if (index >= 0) {
          organizations.splice(index, 1);
        }
        return { org_id: where.org_id };
      },
    },
  };

  await deleteOrganizationRecords(transaction, organizationId);

  assert.deepEqual(posts, []);
  assert.deepEqual(comments, []);
  assert.deepEqual(accessRecords, []);
  assert.deepEqual(requests, []);
  assert.deepEqual(organizations, []);
  assert.equal(reports.length, 2);
  assert.deepEqual(reports[0].reported_content_snapshot, {
    type: "post",
    content: "Organization announcement",
    post_type: "General",
    author_name: "Ari Student",
    organization_id: organizationId,
    organization_name: "Tiger Society",
  });
  assert.deepEqual(reports[1].reported_content_snapshot, {
    type: "comment",
    content: "Thanks!",
    author_name: "Sam Student",
    post_content: "Organization announcement",
    post_type: "General",
    organization_id: organizationId,
    organization_name: "Tiger Society",
  });
});
