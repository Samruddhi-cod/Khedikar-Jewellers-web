import { z } from "zod";
import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";

export const PATCH = route<{ id: string }>({ auth: "admin", limit: [120, 60] }, async ({ params, body }) => {
  const { status } = await body(z.object({ status: z.enum(["PENDING", "APPROVED", "REJECTED"]) }));
  await db.review.update({ where: { id: params.id }, data: { status } });
  return ok();
});

export const DELETE = route<{ id: string }>({ auth: "admin" }, async ({ params }) => {
  await db.review.delete({ where: { id: params.id } });
  return ok();
});
