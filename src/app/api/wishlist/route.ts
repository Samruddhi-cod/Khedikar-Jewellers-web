import { z } from "zod";
import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { ensureWishlist } from "@/lib/server/cart";

/** Toggle: adds the product if missing, removes it if present. */
export const POST = route({ auth: "customer", limit: [120, 60] }, async ({ user, body }) => {
  const { productId } = await body(z.object({ productId: z.string().min(1).max(40) }));
  const p = await db.product.findUnique({ where: { id: productId }, select: { id: true, isActive: true } });
  if (!p || !p.isActive) throw new ApiError(404, "Product not found");
  const w = await ensureWishlist(user.id);
  const key = { wishlistId_productId: { wishlistId: w.id, productId } };
  const existing = await db.wishlistItem.findUnique({ where: key });
  if (existing) {
    await db.wishlistItem.delete({ where: key });
    return ok({ wishlisted: false });
  }
  await db.wishlistItem.create({ data: { wishlistId: w.id, productId } });
  return ok({ wishlisted: true });
});
