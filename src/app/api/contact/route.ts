import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { contactSchema } from "@/lib/validation";

export const POST = route({ limit: [5, 600] }, async ({ body }) => {
  const d = await body(contactSchema);
  await db.contactMessage.create({ data: { name: d.name, phone: d.phone ?? null, email: d.email ?? null, message: d.message } });
  return ok({}, 201);
});
