import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { productSchema } from "@/lib/validation";
import { uniqueSlug } from "@/lib/server/products";
import { Prisma } from "@prisma/client";

export const POST = route({ auth: "admin", limit: [60, 60] }, async ({ body }) => {
  const d = await body(productSchema);
  if (await db.product.findUnique({ where: { sku: d.sku } })) throw new ApiError(409, "SKU already exists", { sku: "Already used" });
  try {
    const p = await db.product.create({
      data: { ...d, name: d.name, slug: await uniqueSlug(d.name), nameMr: d.nameMr ?? null, purityLabel: d.purityLabel ?? null, weightGrams: d.weightGrams ?? null, makingCharge: d.makingCharge ?? null, fixedPrice: d.fixedPrice ?? null },
    });
    return ok({ id: p.id }, 201);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") throw new ApiError(400, "Category not found", { categoryId: "Invalid" });
    throw e;
  }
});
