import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { replySchema } from "@/lib/validation";

export const POST = route<{ id: string }>({ auth: "admin", limit: [60, 60] }, async ({ params, admin, body }) => {
  const d = await body(replySchema);
  await db.reviewReply.create({ data: { reviewId: params.id, adminId: admin.id, body: d.body } });
  return ok({}, 201);
});

export const DELETE = route<{ id: string }>({ auth: "admin" }, async ({ params }) => {
  await db.reviewReply.delete({ where: { id: params.id } }); // here `id` is the reply id
  return ok();
});
