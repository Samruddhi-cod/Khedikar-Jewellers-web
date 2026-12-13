import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { getCart } from "@/lib/server/cart";
import { quoteSchema } from "@/lib/validation";

/** Turns the cart into a quotation request for the shop (used for custom sizing / when online checkout is unavailable). */
export const POST = route({ auth: "customer", limit: [6, 600] }, async ({ user, body }) => {
  const d = await body(quoteSchema);
  const cart = await getCart(user.id);
  if (!cart.lines.length) throw new ApiError(400, "Your cart is empty");
  const lines = cart.lines.map((l) => ({
    productId: l.product.id, name: l.product.name, sku: l.product.sku, quantity: l.quantity,
    estimatedUnitPrice: l.unit, priceNote: l.unit == null ? "price on request" : l.product.rateStale ? "rate not updated today" : null,
  }));
  const enquiry = await db.enquiry.create({
    data: {
      type: "QUOTATION", userId: user.id, name: d.name, phone: d.phone, email: user.email,
      message: d.message || "Please send me a quotation for the items in my cart.",
      details: { lines },
    },
  });
  await db.cartItem.deleteMany({ where: { cart: { userId: user.id } } });
  return ok({ id: enquiry.id }, 201);
});
