import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { categorySchema } from "@/lib/validation";

type P = { id: string };

export const PUT = route<P>({ auth: "admin", limit: [120, 60] }, async ({ params, body }) => {
  const d = await body(categorySchema);
  if (await db.category.findFirst({ where: { name: d.name, NOT: { id: params.id } } })) throw new ApiError(409, "Name already used", { name: "Already exists" });
  await db.category.update({ where: { id: params.id }, data: { ...d, nameMr: d.nameMr ?? null, description: d.description ?? null, imageUrl: d.imageUrl ?? null } });
  return ok();
});

export const DELETE = route<P>({ auth: "admin" }, async ({ params }) => {
  const n = await db.product.count({ where: { categoryId: params.id } });
  if (n > 0) throw new ApiError(409, `This category has ${n} product(s). Move or delete them first, or just hide the category.`);
  await db.category.delete({ where: { id: params.id } });
  return ok();
});
