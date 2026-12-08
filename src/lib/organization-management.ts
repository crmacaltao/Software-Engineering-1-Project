import {
  OrganizationStatus,
  UserRole,
  type Prisma,
} from "@prisma/client";

export function publicOrganizationWhere(): Prisma.OrganizationWhereInput {
  return { status: OrganizationStatus.ACTIVE };
}

export function hasActiveOfficerAccess(
  role: UserRole,
  accessStatus: string | null,
  organizationStatus: OrganizationStatus | null,
) {
  return (
    role === UserRole.STUDENT &&
    accessStatus === "APPROVED" &&
    organizationStatus === OrganizationStatus.ACTIVE
  );
}

type DeleteManyResult = { count: number };
type OrganizationPost = {
  post_id: number;
  content: string;
  post_type: string;
  author: { first_name: string; last_name: string };
  organization: { org_id: number; org_name: string };
};
type OrganizationComment = {
  comment_id: number;
  content: string;
  user: { first_name: string; last_name: string };
  post: {
    content: string;
    post_type: string;
    organization: { org_id: number; org_name: string };
  };
};
type ReportToArchive = {
  report_id: number;
  post_id: number | null;
  comment_id: number | null;
  reported_content_snapshot: Prisma.JsonValue;
};

export type OrganizationDeletionClient = {
  comment: {
    findMany(args: {
      where: { post: { org_id: number } };
      select: {
        comment_id: true;
        content: true;
        user: { select: { first_name: true; last_name: true } };
        post: {
          select: {
            content: true;
            post_type: true;
            organization: { select: { org_id: true; org_name: true } };
          };
        };
      };
    }): Promise<OrganizationComment[]>;
    deleteMany(args: {
      where: { post: { org_id: number } };
    }): Promise<DeleteManyResult>;
  };
  orgAccess: {
    deleteMany(args: { where: { org_id: number } }): Promise<DeleteManyResult>;
  };
  accessRequest: {
    deleteMany(args: { where: { org_id: number } }): Promise<DeleteManyResult>;
  };
  post: {
    findMany(args: {
      where: { org_id: number };
      select: {
        post_id: true;
        content: true;
        post_type: true;
        author: { select: { first_name: true; last_name: true } };
        organization: { select: { org_id: true; org_name: true } };
      };
    }): Promise<OrganizationPost[]>;
    deleteMany(args: { where: { org_id: number } }): Promise<DeleteManyResult>;
  };
  report: {
    findMany(args: {
      where: {
        OR: Array<
          | { post_id: { in: number[] } }
          | { comment_id: { in: number[] } }
        >;
      };
      select: {
        report_id: true;
        post_id: true;
        comment_id: true;
        reported_content_snapshot: true;
      };
    }): Promise<ReportToArchive[]>;
    update(args: {
      where: { report_id: number };
      data: { reported_content_snapshot: Prisma.InputJsonObject };
    }): Promise<unknown>;
  };
  organization: {
    delete(args: { where: { org_id: number } }): Promise<unknown>;
  };
};

export async function deleteOrganizationRecords(
  transaction: OrganizationDeletionClient,
  orgId: number,
) {
  const posts = await transaction.post.findMany({
    where: { org_id: orgId },
    select: {
      post_id: true,
      content: true,
      post_type: true,
      author: { select: { first_name: true, last_name: true } },
      organization: { select: { org_id: true, org_name: true } },
    },
  });
  const comments = await transaction.comment.findMany({
    where: { post: { org_id: orgId } },
    select: {
      comment_id: true,
      content: true,
      user: { select: { first_name: true, last_name: true } },
      post: {
        select: {
          content: true,
          post_type: true,
          organization: { select: { org_id: true, org_name: true } },
        },
      },
    },
  });
  const postIds = posts.map((post) => post.post_id);
  const commentIds = comments.map((comment) => comment.comment_id);

  if (postIds.length > 0 || commentIds.length > 0) {
    const reportTargets = await transaction.report.findMany({
      where: {
        OR: [
          ...(postIds.length > 0 ? [{ post_id: { in: postIds } }] : []),
          ...(commentIds.length > 0
            ? [{ comment_id: { in: commentIds } }]
            : []),
        ],
      },
      select: {
        report_id: true,
        post_id: true,
        comment_id: true,
        reported_content_snapshot: true,
      },
    });
    const postsById = new Map(posts.map((post) => [post.post_id, post]));
    const commentsById = new Map(
      comments.map((comment) => [comment.comment_id, comment]),
    );

    for (const report of reportTargets) {
      if (report.reported_content_snapshot !== null) continue;

      const post =
        report.post_id === null ? undefined : postsById.get(report.post_id);
      if (post) {
        await transaction.report.update({
          where: { report_id: report.report_id },
          data: {
            reported_content_snapshot: {
              type: "post",
              content: post.content,
              post_type: post.post_type,
              author_name: `${post.author.first_name} ${post.author.last_name}`,
              organization_id: post.organization.org_id,
              organization_name: post.organization.org_name,
            },
          },
        });
        continue;
      }

      const comment =
        report.comment_id === null
          ? undefined
          : commentsById.get(report.comment_id);
      if (comment) {
        await transaction.report.update({
          where: { report_id: report.report_id },
          data: {
            reported_content_snapshot: {
              type: "comment",
              content: comment.content,
              author_name: `${comment.user.first_name} ${comment.user.last_name}`,
              post_content: comment.post.content,
              post_type: comment.post.post_type,
              organization_id: comment.post.organization.org_id,
              organization_name: comment.post.organization.org_name,
            },
          },
        });
      }
    }
  }

  await transaction.comment.deleteMany({
    where: { post: { org_id: orgId } },
  });
  await transaction.orgAccess.deleteMany({ where: { org_id: orgId } });
  await transaction.accessRequest.deleteMany({ where: { org_id: orgId } });
  await transaction.post.deleteMany({ where: { org_id: orgId } });
  await transaction.organization.delete({ where: { org_id: orgId } });
}
