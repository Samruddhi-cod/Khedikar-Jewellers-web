import { z } from "zod";
import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";

export const PATCH = route<{ id: string }>({ auth: "admin", limit: [60, 60] }, async ({ params, body }) => {
  const { isActive } = await body(z.object({ isActive: z.boolean() }));
  await db.user.update({ where: { id: params.id }, data: { isActive } });
  return ok();
});

/** Deleting a customer removes their cart, wishlist and reviews; orders are kept only if none exist. */
export const DELETE = route<{ id: string }>({ auth: "admin" }, async ({ params }) => {
  const orders = await db.order.count({ where: { userId: params.id } });
  if (orders > 0) {
    await db.user.update({ where: { id: params.id }, data: { isActive: false } });
    return ok({ deactivatedOnly: true });
  }
  await db.user.delete({ where: { id: params.id } });
  return ok({ deactivatedOnly: false });
});
