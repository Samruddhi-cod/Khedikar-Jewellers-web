import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { reviewSchema } from "@/lib/validation";

/**
 * One review per registered customer (DB unique constraint). Posting again replaces the earlier one and sends it
 * back to moderation. Nothing is public until an admin approves it.
 */
export const POST = route({ auth: "customer", limit: [5, 600] }, async ({ user, body }) => {
  const d = await body(reviewSchema);
  const data = { rating: d.rating, topic: d.topic, categoryId: d.categoryId ?? null, itemBought: d.itemBought ?? null, body: d.body, status: "PENDING" as const };
  await db.review.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  return ok({ status: "PENDING" }, 201);
});
