import { z } from "zod";
import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";

export const PATCH = route<{ id: string }>({ auth: "admin" }, async ({ params, body }) => {
  const { isRead } = await body(z.object({ isRead: z.boolean() }));
  await db.contactMessage.update({ where: { id: params.id }, data: { isRead } });
  return ok();
});

export const DELETE = route<{ id: string }>({ auth: "admin" }, async ({ params }) => {
  await db.contactMessage.delete({ where: { id: params.id } });
  return ok();
});
