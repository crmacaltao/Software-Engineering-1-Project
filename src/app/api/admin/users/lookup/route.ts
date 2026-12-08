import { NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function response(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return response({ message: error.message }, error.statusCode);
    }

    console.error("Student lookup authorization failed.", error);
    return response(
      { message: "We could not look up the student. Please try again." },
      503,
    );
  }

  const schoolId = new URL(request.url).searchParams.get("schoolId")?.trim();
  if (!schoolId || schoolId.length > 64) {
    return response({ message: "Enter a valid school ID." }, 400);
  }

  try {
    const user = await prisma.user.findFirst({
      where: { school_id: schoolId, role: "STUDENT" },
      select: {
        school_id: true,
        first_name: true,
        last_name: true,
        department: true,
      },
    });
    if (!user?.school_id) {
      return response({ message: "No student was found with that school ID." }, 404);
    }

    return response({ user });
  } catch (error) {
    console.error("Student lookup failed.", error);
    return response(
      { message: "We could not look up the student. Please try again." },
      503,
    );
  }
}
