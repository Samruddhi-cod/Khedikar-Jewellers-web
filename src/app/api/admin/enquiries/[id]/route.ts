import { z } from "zod";
import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";

const schema = z.object({ status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED", "CLOSED"]), adminNote: z.string().trim().max(1000).nullable().optional() });

export const PATCH = route<{ id: string }>({ auth: "admin", limit: [120, 60] }, async ({ params, body }) => {
  const d = await body(schema);
  await db.enquiry.update({ where: { id: params.id }, data: { status: d.status, adminNote: d.adminNote ?? null } });
  return ok();
});
