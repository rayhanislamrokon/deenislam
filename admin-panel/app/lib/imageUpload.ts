async function convertImageToWebP(file: File): Promise<File> {
  if (file.type === "image/webp") return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot convert the image to WebP.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.86),
  );
  if (!blob || blob.type !== "image/webp") throw new Error("WebP conversion failed.");
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "image"}.webp`, {
    type: "image/webp",
  });
}

export function resolveManagedMediaUrl(value: string, apiBase: string): string {
  if (value.startsWith("/api/media/") || value.startsWith("/api/media-upload/"))
    return apiBase.replace(/\/$/, "") + value;

  const localMedia = value.match(
    /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(\/api\/media(?:-upload)?\/.*)$/i,
  );
  return localMedia ? apiBase.replace(/\/$/, "") + localMedia[1] : value;
}

function managedUploadEndpoint(value: string, apiBase: string): string {
  const endpoint = new URL(value, apiBase + "/");
  if (!/^\/api\/media-upload\/[A-Za-z0-9._-]+$/.test(endpoint.pathname)) {
    throw new Error("The server did not return a valid image upload endpoint.");
  }
  return apiBase + endpoint.pathname;
}

export async function deleteManagedImage(
  apiBase: string,
  token: string,
  image: {key?: string; url?: string},
  options: {keepalive?: boolean} = {},
) {
  if (!image.key && !image.url) return;
  const isManaged = Boolean(
    image.key ||
      image.url?.includes("/api/media/") ||
      image.url?.includes("/uploads/"),
  );
  if (!isManaged) return;
  const response = await fetch(`${apiBase.replace(/\/$/, "")}/api/admin/media`, {
    method: "DELETE",
    headers: {"Content-Type": "application/json", Authorization: `Bearer ${token}`},
    body: JSON.stringify(image),
    keepalive: options.keepalive,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Unable to delete image from media storage.");
}

export async function uploadManagedImage(
  apiBase: string,
  token: string,
  file: File,
  uploadPath = '/api/admin/books/cover-upload',
  bookTitle?: string,
  bookMediaKind?: "covers" | "content",
) {
  if (!file || (file.type && !file.type.startsWith("image/")))
    throw new Error("Choose a valid image file.");
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Image must be 10 MB or smaller.");
  const webp = await convertImageToWebP(file);
  if (webp.size > 10 * 1024 * 1024)
    throw new Error("The converted WebP image must be 10 MB or smaller.");
  const root = apiBase.replace(/\/$/, "");
  const contentType = "image/webp";
  const prepared = await fetch(`${root}${uploadPath}`, {
    method: "POST",
    headers: {"Content-Type": "application/json", Authorization: `Bearer ${token}`},
    body: JSON.stringify({fileName: webp.name, contentType, bookTitle, bookMediaKind}),
  });
  const details = await prepared.json().catch(() => ({}));
  if (!prepared.ok) throw new Error(details.message || "Unable to prepare image upload.");
  const { key, uploadUrl, publicUrl } = details.data || {};
  if (typeof key !== "string" || typeof uploadUrl !== "string" || typeof publicUrl !== "string")
    throw new Error("The server did not return a valid image upload URL.");
  const uploaded = await fetch(managedUploadEndpoint(uploadUrl, root), {
    method: "PUT",
    headers: {"Content-Type": contentType},
    body: webp,
  });
  const result = await uploaded.json().catch(() => ({}));
  if (!uploaded.ok) throw new Error(result.message || "Image upload failed.");
  return {
    key,
    cleanupToken: typeof result.data?.cleanupToken === "string" ? result.data.cleanupToken : undefined,
    publicUrl: resolveManagedMediaUrl(publicUrl, root),
    contentType: (result.data?.contentType || contentType) as string,
  };
}
