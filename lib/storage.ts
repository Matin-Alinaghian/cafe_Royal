import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "./constants";

export function cloudinaryConfigured(): boolean {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME?.trim() && process.env.CLOUDINARY_API_KEY?.trim() && process.env.CLOUDINARY_API_SECRET?.trim());
}

/**
 * Safe image upload:
 * - Cloudinary signed uploads when credentials exist (required in production).
 * - Local /public/uploads fallback for development only.
 */
export async function uploadImage(file: File): Promise<{ url: string; provider: "cloudinary" | "local" }> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new UploadError("فرمت تصویر مجاز نیست. فقط JPG، PNG، WebP یا AVIF قابل قبول است.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError("حجم تصویر باید کمتر از ۵ مگابایت باشد.");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length < 12) throw new UploadError("فایل تصویر معتبر نیست.");

  if (cloudinaryConfigured()) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = process.env.CLOUDINARY_FOLDER || "royal-coffee";
    const toSign = `folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET ?? ""}`;
    const signature = crypto.createHash("sha1").update(toSign).digest("hex");
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(buffer)], { type: file.type }), "upload");
    form.append("api_key", process.env.CLOUDINARY_API_KEY ?? "");
    form.append("timestamp", String(timestamp));
    form.append("folder", folder);
    form.append("signature", signature);
    const cloud = process.env.CLOUDINARY_CLOUD_NAME ?? "";
    const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/upload`, {
      method: "POST",
      body: form,
    });
    const json = (await res.json().catch(() => null)) as { secure_url?: string; error?: { message?: string } } | null;
    if (!res.ok || !json?.secure_url) {
      console.error("[cloudinary:upload-failed]", json?.error?.message);
      throw new UploadError("بارگذاری تصویر در فضای ابری انجام نشد. دوباره تلاش کنید.");
    }
    return { url: json.secure_url, provider: "cloudinary" };
  }

  if (process.env.NODE_ENV === "production") {
    throw new UploadError("برای بارگذاری تصویر در محیط تولید، متغیرهای Cloudinary را تنظیم کنید.");
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : file.type === "image/avif" ? "avif" : "jpg";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), buffer);
  return { url: `/uploads/${filename}`, provider: "local" };
}

export class UploadError extends Error {}
