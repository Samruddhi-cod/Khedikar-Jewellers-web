import crypto from "node:crypto";
import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { getCart } from "@/lib/server/cart";
import { createRazorpayOrder, razorpayConfigured } from "@/lib/server/razorpay";
import { checkoutSchema } from "@/lib/validation";

/**
 * Creates an order from the cart and a matching Razorpay order. Prices are re-computed here on the server from
 * the current database rates — nothing the browser sends is trusted. Disabled until Razorpay keys are configured.
 */
export const POST = route({ auth: "customer", limit: [10, 600] }, async ({ user, body }) => {
  if (!razorpayConfigured()) throw new ApiError(503, "Online payment is not enabled yet. Please request a quotation instead.");
  const d = await body(checkoutSchema);
  const cart = await getCart(user.id);
  if (!cart.lines.length) throw new ApiError(400, "Your cart is empty");
  if (cart.onRequestCount > 0) throw new ApiError(409, "Some items need a quotation (price on request). Remove them or request a quotation.");
  if (cart.unavailable) throw new ApiError(409, "Some items are no longer available. Please review your cart.");
  if (cart.stale) throw new ApiError(409, "Today's metal rate has not been updated yet, so we can't take payment right now. Please contact the shop.");
  if (cart.lines.some((l) => l.quantity > l.product.stockQuantity)) throw new ApiError(409, "Requested quantity is more than the stock available.");

  const total = cart.subtotal;
  const orderNumber = `KJ-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
  const order = await db.order.create({
    data: {
      orderNumber, userId: user.id, subtotal: total, total,
      shippingName: d.name, shippingPhone: d.phone, shippingAddress: d.address, shippingCity: d.city, shippingPincode: d.pincode,
      customerNote: d.note ?? null,
      items: {
        create: cart.lines.map((l) => ({
          productId: l.product.id, productName: l.product.name, sku: l.product.sku, quantity: l.quantity,
          unitPrice: l.unit!, rateUsed: l.product.price.status === "priced" ? l.product.price.rateUsed : null,
        })),
      },
    },
  });
  try {
    const rz = await createRazorpayOrder(total * 100, orderNumber);
    await db.order.update({ where: { id: order.id }, data: { razorpayOrderId: rz.id } });
    return ok({ orderNumber, razorpayOrderId: rz.id, amount: rz.amount, keyId: process.env.RAZORPAY_KEY_ID, name: d.name, phone: d.phone, email: user.email });
  } catch (e) {
    await db.order.update({ where: { id: order.id }, data: { status: "PAYMENT_FAILED" } });
    console.error("[checkout]", e);
    throw new ApiError(502, "Could not start the payment. Please try again.");
  }
});
