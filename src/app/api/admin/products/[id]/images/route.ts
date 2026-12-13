import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { storeImage } from "@/lib/server/storage";

type P = { id: string };

/** Upload one or more images for a product (multipart field name: files). */
export const POST = route<P>({ auth: "admin", limit: [60, 600] }, async ({ req, params }) => {
  const p = await db.product.findUnique({ where: { id: params.id }, select: { id: true, name: true, _count: { select: { images: true } } } });
  if (!p) throw new ApiError(404, "Product not found");
  const files = (await req.formData()).getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) throw new ApiError(400, "No images received");
  if (files.length + p._count.images > 10) throw new ApiError(400, "A product can have at most 10 images");
  let order = p._count.images;
  for (const f of files) {
    const s = await storeImage(f, "khedikar/products");
    await db.productImage.create({ data: { productId: p.id, url: s.url, publicId: s.publicId, alt: p.name, sortOrder: order++ } });
  }
  return ok({}, 201);
});
