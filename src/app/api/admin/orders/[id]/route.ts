import { z } from "zod";
import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";

const schema = z.object({
  status: z.enum(["PENDING_PAYMENT", "PAID", "CONFIRMED", "PROCESSING", "READY", "COMPLETED", "CANCELLED", "PAYMENT_FAILED"]),
  adminNote: z.string().trim().max(500).nullable().optional(),
});

export const PATCH = route<{ id: string }>({ auth: "admin", limit: [120, 60] }, async ({ params, body }) => {
  const d = await body(schema);
  const o = await db.order.findUnique({ where: { id: params.id } });
  if (!o) throw new ApiError(404, "Order not found");
  // Admin must not be able to mark an unpaid order as paid — only a verified Razorpay payment can do that.
  if (d.status === "PAID" && o.status !== "PAID") throw new ApiError(400, "Orders become PAID only through a verified payment.");
  if (["CONFIRMED", "PROCESSING", "READY", "COMPLETED"].includes(d.status) && !o.paidAt) throw new ApiError(400, "This order has no verified payment yet.");
  await db.order.update({ where: { id: o.id }, data: { status: d.status, adminNote: d.adminNote ?? o.adminNote } });
  return ok();
});
