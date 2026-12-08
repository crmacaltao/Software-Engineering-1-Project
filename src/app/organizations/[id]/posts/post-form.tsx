"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast-provider";
import AssetImage from "@/components/asset-image";
import { UI_ASSETS } from "@/lib/ui-assets";

type PostFormProps = {
  orgId: number;
  mode: "create" | "edit";
  postId?: number;
  initialContent?: string;
  initialPostType?: string;
  currentImageUrl?: string | null;
};

const FIELD_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-forest focus:ring-2 focus:ring-forest/20";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export default function PostForm({
  orgId,
  mode,
  postId,
  initialContent = "",
  initialPostType = "General",
  currentImageUrl = null,
}: PostFormProps) {
  const router = useRouter();
  const showToast = useToast();
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("image");
    if (file instanceof File && file.size > MAX_IMAGE_BYTES) {
      setMessage("Images must be 2 MB or smaller.");
      showToast("Images must be 2 MB or smaller.", "error");
      setSaving(false);
      return;
    }

    try {
      const endpoint =
        mode === "create"
          ? `/api/organizations/${orgId}/posts`
          : `/api/organizations/${orgId}/posts/${postId}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PUT",
        body: formData,
      });
      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        setMessage(result.message ?? "The post could not be saved.");
        showToast(result.message ?? "The post could not be saved.", "error");
        return;
      }

      showToast(mode === "create" ? "Post published." : "Post updated.");
      router.push(`/organizations/${orgId}`);
      router.refresh();
    } catch {
      setMessage("The post could not be saved. Please try again.");
      showToast("The post could not be saved. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
      <label className="block text-sm font-medium text-slate-700">
        Post type
        <input
          className={FIELD_CLASS}
          defaultValue={initialPostType}
          maxLength={80}
          minLength={1}
          name="post_type"
          placeholder="For example, Announcement"
          required
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Post text
        <textarea
          className={FIELD_CLASS}
          defaultValue={initialContent}
          maxLength={10000}
          minLength={1}
          name="content"
          required
          rows={7}
        />
      </label>
      {currentImageUrl && (
        <div className="rounded-xl bg-[#f7f8f5] p-4">
          <p className="text-sm font-medium text-slate-700">Current image</p>
          <AssetImage
            alt="Current post image"
            className="mt-2 aspect-video w-full max-w-xl rounded-lg"
            filename={UI_ASSETS.postPlaceholder}
            fit="contain"
            source={currentImageUrl}
            sizes="(max-width: 640px) 100vw, 576px"
          />
          <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
            <input name="remove_image" type="checkbox" value="true" />
            Remove current image
          </label>
        </div>
      )}
      <label className="block text-sm font-medium text-slate-700">
        {currentImageUrl ? "Replace image (optional)" : "Image (optional)"}
        <input
          className={`${FIELD_CLASS} file:mr-3 file:rounded-md file:border-0 file:bg-forest/10 file:px-3 file:py-2 file:font-semibold file:text-forest`}
          accept="image/jpeg,image/png,image/webp"
          name="image"
          type="file"
        />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          JPG, PNG, or WebP up to 2 MB.
        </span>
      </label>
      <button
        className="rounded-lg bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={saving}
        type="submit"
      >
        {saving ? "Saving…" : mode === "create" ? "Publish post" : "Save changes"}
      </button>
      <p className="min-h-5 text-sm text-red-700" aria-live="polite">
        {message}
      </p>
    </form>
  );
}
