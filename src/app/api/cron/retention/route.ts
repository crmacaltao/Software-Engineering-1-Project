import {
  AccessRequestStatus,
  ContentStatus,
  Prisma,
  ReportStatus,
} from "@prisma/client";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { deletePostImage } from "@/lib/post-images";
import {
  getRetentionCutoffs,
  isAuthorizedCronRequest,
  parseDryRun,
} from "@/lib/retention";
import { prisma } from "@/lib/prisma";

export const maxDuration = 300;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const EXPIRED_REPORT_STATUSES = [
  ReportStatus.RESOLVED,
  ReportStatus.DISMISSED,
] as const;
const EXPIRED_REQUEST_STATUSES = [
  AccessRequestStatus.APPROVED,
  AccessRequestStatus.REJECTED,
  AccessRequestStatus.WITHDRAWN,
] as const;

type RetentionCounts = {
  reports_eligible: number;
  reports_deleted: number;
  access_requests_eligible: number;
  access_requests_deleted: number;
  unverified_users_eligible: number;
  unverified_users_deleted: number;
  unverified_users_deferred: number;
  posts_eligible: number;
  posts_deleted: number;
  posts_deferred_storage_error: number;
  comments_eligible: number;
  comments_deleted: number;
  images_eligible: number;
  images_deleted: number;
  report_snapshots_eligible: number;
  report_snapshots_created: number;
};

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

export async function GET(request: Request) {
  const startedAt = new Date();
  const runId = randomUUID();
  const secret = process.env.CRON_SECRET;

  if (!secret || Buffer.byteLength(secret) < 32) {
    console.error(
      JSON.stringify({
        event: "retention_job_configuration_error",
        run_id: runId,
        message: "CRON_SECRET is missing or shorter than 32 bytes.",
      }),
    );
    return response({ message: "Retention job is not configured." }, 503);
  }

  if (!isAuthorizedCronRequest(request.headers.get("authorization"), secret)) {
    console.warn(
      JSON.stringify({
        event: "retention_job_unauthorized",
        run_id: runId,
        at: startedAt.toISOString(),
      }),
    );
    return response({ message: "Unauthorized." }, 401);
  }

  const dryRun = parseDryRun(
    new URL(request.url).searchParams.get("dryRun"),
  );
  if (dryRun === null) {
    return response(
      { message: "Use dryRun=true or dryRun=false." },
      400,
    );
  }

  const cutoffs = getRetentionCutoffs(startedAt);
  const counts: RetentionCounts = {
    reports_eligible: 0,
    reports_deleted: 0,
    access_requests_eligible: 0,
    access_requests_deleted: 0,
    unverified_users_eligible: 0,
    unverified_users_deleted: 0,
    unverified_users_deferred: 0,
    posts_eligible: 0,
    posts_deleted: 0,
    posts_deferred_storage_error: 0,
    comments_eligible: 0,
    comments_deleted: 0,
    images_eligible: 0,
    images_deleted: 0,
    report_snapshots_eligible: 0,
    report_snapshots_created: 0,
  };
  const errors: Array<{ scope: string; record_id?: number; message: string }> =
    [];

  console.info(
    JSON.stringify({
      event: "retention_job_started",
      run_id: runId,
      dry_run: dryRun,
      started_at: startedAt.toISOString(),
      cutoffs: {
        content: cutoffs.content.toISOString(),
        reports: cutoffs.reports.toISOString(),
        unverified_users: cutoffs.unverifiedUsers.toISOString(),
      },
    }),
  );

  try {
    const expiredReportsWhere: Prisma.ReportWhereInput = {
      status: { in: [...EXPIRED_REPORT_STATUSES] },
      created_at: { lt: cutoffs.reports },
    };
    counts.reports_eligible = await prisma.report.count({
      where: expiredReportsWhere,
    });
    if (!dryRun) {
      counts.reports_deleted = (
        await prisma.report.deleteMany({ where: expiredReportsWhere })
      ).count;
    }

    const expiredRequestsWhere: Prisma.AccessRequestWhereInput = {
      status: { in: [...EXPIRED_REQUEST_STATUSES] },
      reviewed_at: { lt: cutoffs.reports },
    };
    counts.access_requests_eligible = await prisma.accessRequest.count({
      where: expiredRequestsWhere,
    });
    if (!dryRun) {
      counts.access_requests_deleted = (
        await prisma.accessRequest.deleteMany({
          where: expiredRequestsWhere,
        })
      ).count;
    }

    const expiredUnverifiedUsersWhere: Prisma.UserWhereInput = {
      email_verified: false,
      created_at: { lt: cutoffs.unverifiedUsers },
    };
    const deletableUnverifiedUsersWhere: Prisma.UserWhereInput = {
      ...expiredUnverifiedUsersWhere,
      access_requests: { none: {} },
      reviewed_requests: { none: {} },
      org_accesses: { none: {} },
      authored_posts: { none: {} },
      comments: { none: {} },
      reports: { none: {} },
      reviewed_reports: { none: {} },
      blocked_words: { none: {} },
    };
    counts.unverified_users_eligible = await prisma.user.count({
      where: expiredUnverifiedUsersWhere,
    });
    const deletableUnverifiedUsers = await prisma.user.count({
      where: deletableUnverifiedUsersWhere,
    });
    counts.unverified_users_deferred =
      counts.unverified_users_eligible - deletableUnverifiedUsers;
    if (!dryRun) {
      counts.unverified_users_deleted = (
        await prisma.user.deleteMany({
          where: deletableUnverifiedUsersWhere,
        })
      ).count;
    }

    const expiredPostsWhere: Prisma.PostWhereInput = {
      OR: [
        { deleted_at: { lt: cutoffs.content } },
        {
          deleted_at: null,
          status: { in: [ContentStatus.HIDDEN, ContentStatus.REMOVED] },
          updated_at: { lt: cutoffs.content },
        },
      ],
    };
    const postCandidates = await prisma.post.findMany({
      where: expiredPostsWhere,
      orderBy: { post_id: "asc" },
      select: {
        post_id: true,
        content: true,
        post_type: true,
        image_path: true,
        author: { select: { first_name: true, last_name: true } },
        organization: {
          select: { org_id: true, org_name: true },
        },
      },
    });
    counts.posts_eligible = postCandidates.length;
    counts.images_eligible = postCandidates.filter(
      (post) => post.image_path !== null,
    ).length;

    const postsToDelete: typeof postCandidates = [];
    if (dryRun) {
      postsToDelete.push(...postCandidates);
    } else {
      for (const post of postCandidates) {
        if (post.image_path) {
          try {
            await deletePostImage(post.image_path);
            counts.images_deleted += 1;
          } catch (error) {
            counts.posts_deferred_storage_error += 1;
            errors.push({
              scope: "post_image",
              record_id: post.post_id,
              message: errorMessage(error),
            });
            continue;
          }
        }
        postsToDelete.push(post);
      }
    }

    const staleCommentsWhere: Prisma.CommentWhereInput = {
      OR: [
        { deleted_at: { lt: cutoffs.content } },
        {
          deleted_at: null,
          status: { in: [ContentStatus.HIDDEN, ContentStatus.REMOVED] },
          created_at: { lt: cutoffs.content },
        },
      ],
    };
    const commentsWhere: Prisma.CommentWhereInput = {
      OR: [
        ...(postsToDelete.length
          ? [{ post_id: { in: postsToDelete.map((post) => post.post_id) } }]
          : []),
        staleCommentsWhere,
      ],
    };
    const commentsToDelete = await prisma.comment.findMany({
      where: commentsWhere,
      orderBy: { comment_id: "asc" },
      select: {
        comment_id: true,
        content: true,
        user: { select: { first_name: true, last_name: true } },
        post: {
          select: {
            content: true,
            post_type: true,
            organization: {
              select: { org_id: true, org_name: true },
            },
          },
        },
      },
    });
    counts.comments_eligible = commentsToDelete.length;

    if (postsToDelete.length > 0 || commentsToDelete.length > 0) {
      const postMap = new Map(
        postsToDelete.map((post) => [post.post_id, post]),
      );
      const commentMap = new Map(
        commentsToDelete.map((comment) => [comment.comment_id, comment]),
      );
      const reportTargetsWhere: Prisma.ReportWhereInput = {
        OR: [
          ...(postsToDelete.length
            ? [{ post_id: { in: postsToDelete.map((post) => post.post_id) } }]
            : []),
          ...(commentsToDelete.length
            ? [
                {
                  comment_id: {
                    in: commentsToDelete.map((comment) => comment.comment_id),
                  },
                },
              ]
            : []),
        ],
        ...(dryRun ? { NOT: expiredReportsWhere } : {}),
      };
      const reportTargets = await prisma.report.findMany({
        where: reportTargetsWhere,
        select: {
          report_id: true,
          post_id: true,
          comment_id: true,
          reported_content_snapshot: true,
        },
      });
      const reportsToSnapshot = reportTargets.flatMap((report) => {
        if (report.reported_content_snapshot !== null) {
          return [];
        }

        if (report.post_id !== null) {
          const post = postMap.get(report.post_id);
          if (!post) {
            return [];
          }
          return [
            {
              report_id: report.report_id,
              snapshot: {
                type: "post",
                content: post.content,
                post_type: post.post_type,
                author_name: `${post.author.first_name} ${post.author.last_name}`,
                organization_id: post.organization.org_id,
                organization_name: post.organization.org_name,
              } satisfies Prisma.InputJsonObject,
            },
          ];
        }

        if (report.comment_id !== null) {
          const comment = commentMap.get(report.comment_id);
          if (!comment) {
            return [];
          }
          return [
            {
              report_id: report.report_id,
              snapshot: {
                type: "comment",
                content: comment.content,
                author_name: `${comment.user.first_name} ${comment.user.last_name}`,
                post_content: comment.post.content,
                post_type: comment.post.post_type,
                organization_id: comment.post.organization.org_id,
                organization_name: comment.post.organization.org_name,
              } satisfies Prisma.InputJsonObject,
            },
          ];
        }

        return [];
      });

      counts.report_snapshots_eligible = reportsToSnapshot.length;
      if (!dryRun) {
        const deleted = await prisma.$transaction(async (transaction) => {
          for (const item of reportsToSnapshot) {
            await transaction.report.update({
              where: { report_id: item.report_id },
              data: { reported_content_snapshot: item.snapshot },
            });
          }

          const deletedComments = await transaction.comment.deleteMany({
            where: {
              comment_id: {
                in: commentsToDelete.map((comment) => comment.comment_id),
              },
            },
          });
          const deletedPosts = await transaction.post.deleteMany({
            where: {
              post_id: {
                in: postsToDelete.map((post) => post.post_id),
              },
            },
          });

          return {
            comments: deletedComments.count,
            posts: deletedPosts.count,
          };
        });
        counts.comments_deleted = deleted.comments;
        counts.posts_deleted = deleted.posts;
        counts.report_snapshots_created = reportsToSnapshot.length;
      }
    }

    const remainingPosts = await prisma.post.findMany({
      where: expiredPostsWhere,
      select: { post_id: true },
    });
    const remainingComments = await prisma.comment.count({
      where: {
        OR: [
          staleCommentsWhere,
          ...(remainingPosts.length
            ? [
                {
                  post_id: {
                    in: remainingPosts.map((post) => post.post_id),
                  },
                },
              ]
            : []),
        ],
      },
    });
    const finishedAt = new Date();
    const result = {
      run_id: runId,
      dry_run: dryRun,
      started_at: startedAt.toISOString(),
      finished_at: finishedAt.toISOString(),
      cutoffs: {
        content: cutoffs.content.toISOString(),
        reports: cutoffs.reports.toISOString(),
        unverified_users: cutoffs.unverifiedUsers.toISOString(),
      },
      counts,
      remaining_candidates: {
        posts: remainingPosts.length,
        comments: remainingComments,
      },
      errors,
    };

    console.info(
      JSON.stringify({ event: "retention_job_completed", ...result }),
    );
    return response(result, errors.length > 0 ? 500 : 200);
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "retention_job_failed",
        run_id: runId,
        dry_run: dryRun,
        started_at: startedAt.toISOString(),
        counts,
        error: errorMessage(error),
      }),
    );
    return response(
      {
        run_id: runId,
        message: "The retention job could not complete.",
        counts,
      },
      500,
    );
  }
}
