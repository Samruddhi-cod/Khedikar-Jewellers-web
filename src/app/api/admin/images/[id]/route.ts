import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { deleteImage } from "@/lib/server/storage";

export const DELETE = route<{ id: string }>({ auth: "admin" }, async ({ params }) => {
  const img = await db.productImage.findUnique({ where: { id: params.id } });
  if (!img) throw new ApiError(404, "Image not found");
  await db.productImage.delete({ where: { id: img.id } });
  // Sample images shipped in /public/img are kept on disk; only uploaded files are removed.
  if (!img.url.startsWith("/img/")) await deleteImage(img.publicId, img.url);
  return ok();
});
