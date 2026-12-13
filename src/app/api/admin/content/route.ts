import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { contentBlockSchema } from "@/lib/validation";

export const POST = route({ auth: "admin", limit: [60, 60] }, async ({ body }) => {
  const d = await body(contentBlockSchema);
  const c = await db.contentBlock.create({ data: { ...d, title: d.title ?? null, subtitle: d.subtitle ?? null, imageUrl: d.imageUrl ?? null, linkUrl: d.linkUrl ?? null } });
  return ok({ id: c.id }, 201);
});
