import { z } from "zod";
import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";

type P = { itemId: string };

async function owned(userId: string, id: string) {
  const item = await db.cartItem.findFirst({ where: { id, cart: { userId } }, include: { product: true } });
  if (!item) throw new ApiError(404, "Cart item not found");
  return item;
}

export const PATCH = route<P>({ auth: "customer", limit: [120, 60] }, async ({ user, params, body }) => {
  const { quantity } = await body(z.object({ quantity: z.coerce.number().int().min(1).max(10) }));
  const item = await owned(user.id, params.itemId);
  await db.cartItem.update({ where: { id: item.id }, data: { quantity: Math.min(quantity, Math.max(1, item.product.stockQuantity)) } });
  return ok();
});

export const DELETE = route<P>({ auth: "customer", limit: [120, 60] }, async ({ user, params }) => {
  const item = await owned(user.id, params.itemId);
  await db.cartItem.delete({ where: { id: item.id } });
  return ok();
});
