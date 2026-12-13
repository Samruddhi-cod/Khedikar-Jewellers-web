import { z } from "zod";
import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { ensureCart, getCart } from "@/lib/server/cart";

export const GET = route({ auth: "customer" }, async ({ user }) => ok(await getCart(user.id)));

const addSchema = z.object({ productId: z.string().min(1).max(40), quantity: z.coerce.number().int().min(1).max(10).default(1) });

export const POST = route({ auth: "customer", limit: [60, 60] }, async ({ user, body }) => {
  const d = await body(addSchema);
  const p = await db.product.findUnique({ where: { id: d.productId } });
  if (!p || !p.isActive) throw new ApiError(404, "This product is no longer available");
  if (!p.inStock || p.stockQuantity < 1) throw new ApiError(409, "This piece is currently out of stock — send us an enquiry instead.");
  const cart = await ensureCart(user.id);
  const existing = await db.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId: p.id } } });
  const quantity = Math.min(10, p.stockQuantity, (existing?.quantity ?? 0) + d.quantity);
  await db.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: p.id } },
    create: { cartId: cart.id, productId: p.id, quantity },
    update: { quantity },
  });
  const agg = await db.cartItem.aggregate({ where: { cartId: cart.id }, _sum: { quantity: true } });
  return ok({ cartCount: agg._sum.quantity ?? 0 }, 201);
});
