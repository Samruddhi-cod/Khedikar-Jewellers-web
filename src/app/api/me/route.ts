import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { profileSchema } from "@/lib/validation";

export const GET = route({ auth: "optional" }, async ({ user }) => {
  if (!user) return ok({ user: null });
  const [cart, wish] = await Promise.all([
    db.cartItem.aggregate({ where: { cart: { userId: user.id } }, _sum: { quantity: true } }),
    db.wishlistItem.findMany({ where: { wishlist: { userId: user.id } }, select: { productId: true } }),
  ]);
  return ok({ user: { id: user.id, name: user.name, email: user.email }, cartCount: cart._sum.quantity ?? 0, wishlist: wish.map((w) => w.productId) });
});

export const PUT = route({ auth: "customer", limit: [30, 60] }, async ({ user, body }) => {
  const d = await body(profileSchema);
  await db.user.update({ where: { id: user.id }, data: { name: d.name, phone: d.phone ?? null, address: d.address ?? null, city: d.city ?? null, pincode: d.pincode ?? null } });
  return ok();
});
