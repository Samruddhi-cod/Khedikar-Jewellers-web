import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { categorySchema } from "@/lib/validation";
import { slugify } from "@/lib/server/products";

export const POST = route({ auth: "admin", limit: [60, 60] }, async ({ body }) => {
  const d = await body(categorySchema);
  const slug = slugify(d.name);
  if (await db.category.findFirst({ where: { OR: [{ slug }, { name: d.name }] } })) throw new ApiError(409, "A category with this name already exists", { name: "Already exists" });
  const c = await db.category.create({ data: { ...d, nameMr: d.nameMr ?? null, description: d.description ?? null, imageUrl: d.imageUrl ?? null, slug } });
  return ok({ id: c.id }, 201);
});
