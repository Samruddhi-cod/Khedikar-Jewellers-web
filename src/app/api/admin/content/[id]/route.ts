import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { contentBlockSchema } from "@/lib/validation";

export const PUT = route<{ id: string }>({ auth: "admin", limit: [120, 60] }, async ({ params, body }) => {
  const d = await body(contentBlockSchema);
  await db.contentBlock.update({ where: { id: params.id }, data: { ...d, title: d.title ?? null, subtitle: d.subtitle ?? null, imageUrl: d.imageUrl ?? null, linkUrl: d.linkUrl ?? null } });
  return ok();
});

export const DELETE = route<{ id: string }>({ auth: "admin" }, async ({ params }) => {
  await db.contentBlock.delete({ where: { id: params.id } });
  return ok();
});
