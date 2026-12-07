import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/email-verification";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const result = await verifyEmailToken(token);
  const status =
    result === "verified" ? 200 : result === "expired" ? 410 : 400;

  return NextResponse.json(
    { status: result },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
