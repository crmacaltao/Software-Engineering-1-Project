"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeletePostButton({
  orgId,
  postId,
}: {
  orgId: number;
  postId: number;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function deletePost() {
    if (!window.confirm("Remove this post from public feeds?")) {
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch(
        `/api/organizations/${orgId}/posts/${postId}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const result = (await response.json()) as { message?: string };
        window.alert(result.message ?? "The post could not be removed.");
        return;
      }

      router.refresh();
    } catch {
      window.alert("The post could not be removed. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <button
      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
      disabled={deleting}
      onClick={deletePost}
      type="button"
    >
      {deleting ? "Removing…" : "Delete"}
    </button>
  );
}
