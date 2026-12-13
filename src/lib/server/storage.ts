import "server-only";
import { v2 as cloudinary } from "cloudinary";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { ApiError } from "./api";

export const cloudinaryConfigured = () =>
  !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

const MAX_BYTES = 5 * 1024 * 1024;

/** Detect the real image type from magic bytes — never trust the filename or the browser-sent MIME type. */
function sniff(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", mime: "image/png" };
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

export type Stored = { url: string; publicId: string | null };

export async function storeImage(file: File, folder = "khedikar"): Promise<Stored> {
  if (file.size > MAX_BYTES) throw new ApiError(400, "Image is larger than 5 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) throw new ApiError(400, "Only JPG, PNG or WebP images are allowed");

  if (cloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    const res = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder, resource_type: "image" }, (err, r) => (err || !r ? reject(err) : resolve(r)))
        .end(buf);
    });
    return { url: res.secure_url, publicId: res.public_id };
  }

  // Development fallback: local disk. Not suitable for serverless hosting — configure Cloudinary there.
  const name = `${crypto.randomUUID()}.${kind.ext}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, name), buf);
  return { url: `/uploads/${name}`, publicId: null };
}

export async function deleteImage(publicId: string | null | undefined, url?: string) {
  try {
    if (publicId && cloudinaryConfigured()) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
      await cloudinary.uploader.destroy(publicId);
    } else if (url?.startsWith("/uploads/")) {
      await fs.unlink(path.join(process.cwd(), "public", "uploads", path.basename(url)));
    }
  } catch {
    /* best effort */
  }
}
