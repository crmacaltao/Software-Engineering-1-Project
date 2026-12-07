import { del, put } from "@vercel/blob";
import { randomUUID } from "node:crypto";

export const MAX_POST_IMAGE_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_POST_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AcceptedPostImageType = (typeof ACCEPTED_POST_IMAGE_TYPES)[number];

const IMAGE_EXTENSIONS: Record<AcceptedPostImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function getPostImageType(
  bytes: Uint8Array,
): AcceptedPostImageType | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function isPostImage(file: FormDataEntryValue | null): file is File {
  return (
    typeof file !== "string" &&
    file !== null &&
    typeof file.arrayBuffer === "function" &&
    file.size > 0
  );
}

export async function uploadPostImage(file: File, orgId: number) {
  if (file.size > MAX_POST_IMAGE_BYTES) {
    throw new Error("IMAGE_TOO_LARGE");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = getPostImageType(bytes);
  if (!contentType || file.type !== contentType) {
    throw new Error("INVALID_IMAGE_TYPE");
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN is not configured.");
  }
  getBlobPublicBaseUrl();

  const pathname = `organizations/${orgId}/posts/${randomUUID()}.${IMAGE_EXTENSIONS[contentType]}`;
  const result = await put(pathname, Buffer.from(bytes), {
    access: "public",
    contentType,
    addRandomSuffix: false,
    cacheControlMaxAge: 60 * 60 * 24 * 30,
    maximumSizeInBytes: MAX_POST_IMAGE_BYTES,
  });

  return { pathname: result.pathname, contentType };
}

export function getPostImageUrl(pathname: string) {
  if (
    !pathname.startsWith("organizations/") ||
    pathname.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    throw new Error("Invalid post image path.");
  }

  const baseUrl = getBlobPublicBaseUrl();
  const encodedPath = pathname
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return new URL(encodedPath, `${baseUrl}/`).toString();
}

function getBlobPublicBaseUrl() {
  const baseUrl = process.env.BLOB_PUBLIC_BASE_URL;
  if (!baseUrl) {
    throw new Error("BLOB_PUBLIC_BASE_URL is not configured.");
  }

  const base = new URL(baseUrl);
  if (
    base.protocol !== "https:" ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    (base.pathname !== "" && base.pathname !== "/")
  ) {
    throw new Error("BLOB_PUBLIC_BASE_URL must be an HTTPS origin.");
  }

  return base.origin;
}

export async function deletePostImage(pathname: string | null) {
  if (!pathname) {
    return;
  }

  if (!pathname.startsWith("organizations/") || pathname.includes("..")) {
    throw new Error("Invalid post image path.");
  }

  await del(pathname);
}
