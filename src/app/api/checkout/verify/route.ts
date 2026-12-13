import { z } from "zod";
import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { verifyRazorpaySignature } from "@/lib/server/razorpay";

const schema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
});

/** A payment is marked PAID only after the Razorpay signature is verified server-side. Never trusts the client. */
export const POST = route({ auth: "customer", limit: [20, 600] }, async ({ user, body }) => {
  const d = await body(schema);
  const order = await db.order.findFirst({ where: { razorpayOrderId: d.razorpay_order_id, userId: user.id }, include: { items: true } });
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status === "PAID") return ok({ orderNumber: order.orderNumber });
  if (!verifyRazorpaySignature(d.razorpay_order_id, d.razorpay_payment_id, d.razorpay_signature)) {
    await db.order.update({ where: { id: order.id }, data: { status: "PAYMENT_FAILED" } });
    throw new ApiError(400, "Payment verification failed. If money was deducted, contact the shop with your order number.");
  }
  await db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: { status: "PAID", razorpayPaymentId: d.razorpay_payment_id, paidAt: new Date() } });
    for (const it of order.items) {
      if (it.productId) {
        const p = await tx.product.update({ where: { id: it.productId }, data: { stockQuantity: { decrement: it.quantity } } });
        if (p.stockQuantity <= 0) await tx.product.update({ where: { id: p.id }, data: { stockQuantity: 0, inStock: false } });
      }
    }
    await tx.cartItem.deleteMany({ where: { cart: { userId: user.id } } });
  });
  return ok({ orderNumber: order.orderNumber });
});
