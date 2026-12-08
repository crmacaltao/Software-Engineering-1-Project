import { redirect } from "next/navigation";
import { AuthorizationError, requireUser } from "@/lib/auth";

export async function requirePageUser(returnPath: string) {
  try {
    return await requireUser();
  } catch (error) {
    if (error instanceof AuthorizationError && error.statusCode === 401) {
      redirect(`/login?next=${encodeURIComponent(returnPath)}`);
    }

    throw error;
  }
}
