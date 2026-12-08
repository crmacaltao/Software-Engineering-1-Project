import { ContentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { AuthorizationError, requireUser } from "@/lib/auth";
import { publicOrganizationWhere } from "@/lib/organization-management";
import { getPostImageUrl } from "@/lib/post-images";
import { prisma } from "@/lib/prisma";

const PAGE_SIZE = 10;

export async function GET(request: Request) {
  try {
    await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.statusCode, headers: { "Cache-Control": "no-store" } },
      );
    }

    console.error("Feed authorization failed.", error);
    return NextResponse.json(
      { message: "Could not load more posts. Please try again." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const cursorValue = new URL(request.url).searchParams.get("cursor");
  if (!cursorValue || !/^\d+$/.test(cursorValue)) {
    return NextResponse.json(
      { message: "Invalid feed cursor." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const cursor = Number(cursorValue);
  if (!Number.isSafeInteger(cursor) || cursor <= 0) {
    return NextResponse.json(
      { message: "Invalid feed cursor." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const cursorPost = await prisma.post.findFirst({
      where: {
        post_id: cursor,
        status: ContentStatus.VISIBLE,
        deleted_at: null,
        organization: publicOrganizationWhere(),
      },
      select: { created_at: true, post_id: true },
    });

    if (!cursorPost) {
      return NextResponse.json(
        { message: "Feed cursor is no longer available." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const posts = await prisma.post.findMany({
      where: {
        status: ContentStatus.VISIBLE,
        deleted_at: null,
        organization: publicOrganizationWhere(),
        OR: [
          { created_at: { lt: cursorPost.created_at } },
          {
            created_at: cursorPost.created_at,
            post_id: { lt: cursorPost.post_id },
          },
        ],
      },
      orderBy: [{ created_at: "desc" }, { post_id: "desc" }],
      take: PAGE_SIZE + 1,
      select: {
        post_id: true,
        org_id: true,
        content: true,
        post_type: true,
        image_path: true,
        created_at: true,
        organization: { select: { org_name: true } },
        author: { select: { first_name: true, last_name: true } },
      },
    });

    const hasMore = posts.length > PAGE_SIZE;
    const visiblePosts = posts.slice(0, PAGE_SIZE);
    return NextResponse.json(
      {
        posts: visiblePosts.map((post) => ({
          post_id: post.post_id,
          org_id: post.org_id,
          content: post.content,
          post_type: post.post_type,
          image_url: post.image_path
            ? getPostImageUrl(post.image_path)
            : null,
          created_at: post.created_at.toISOString(),
          organization: post.organization,
          author: post.author,
        })),
        nextCursor: hasMore
          ? visiblePosts[visiblePosts.length - 1]?.post_id ?? null
          : null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not load the organization feed.", error);
    return NextResponse.json(
      { message: "Could not load more posts. Please try again." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
