import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { productSchema } from "@/lib/validation";
import { deleteImage } from "@/lib/server/storage";

type P = { id: string };

export const PUT = route<P>({ auth: "admin", limit: [120, 60] }, async ({ params, body }) => {
  const d = await body(productSchema);
  const existing = await db.product.findUnique({ where: { id: params.id } });
  if (!existing) throw new ApiError(404, "Product not found");
  const clash = await db.product.findFirst({ where: { sku: d.sku, NOT: { id: params.id } } });
  if (clash) throw new ApiError(409, "SKU already exists", { sku: "Already used" });
  await db.product.update({
    where: { id: params.id },
    data: { ...d, nameMr: d.nameMr ?? null, purityLabel: d.purityLabel ?? null, weightGrams: d.weightGrams ?? null, makingCharge: d.makingCharge ?? null, fixedPrice: d.fixedPrice ?? null },
  });
  return ok();
});

export const DELETE = route<P>({ auth: "admin", limit: [60, 60] }, async ({ params }) => {
  const p = await db.product.findUnique({ where: { id: params.id }, include: { images: true } });
  if (!p) throw new ApiError(404, "Product not found");
  await db.product.delete({ where: { id: p.id } }); // order history keeps its own name/SKU snapshot; FK is SET NULL
  await Promise.all(p.images.map((i) => deleteImage(i.publicId, i.url)));
  return ok();
});
