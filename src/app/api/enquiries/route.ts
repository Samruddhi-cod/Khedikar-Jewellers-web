import { route, ok } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { enquirySchema } from "@/lib/validation";

/** Product / custom-jewellery / general enquiries. Guests may submit; logged-in customers get them in their history. */
export const POST = route({ auth: "optional", limit: [6, 600] }, async ({ user, body }) => {
  const d = await body(enquirySchema);
  let productId: string | null = null;
  if (d.productId) productId = (await db.product.findUnique({ where: { id: d.productId }, select: { id: true } }))?.id ?? null;
  const e = await db.enquiry.create({
    data: {
      type: productId ? "PRODUCT" : d.type === "PRODUCT" ? "GENERAL" : d.type,
      userId: user?.id ?? null, productId, name: d.name, phone: d.phone, email: d.email ?? user?.email ?? null, message: d.message,
    },
  });
  return ok({ id: e.id }, 201);
});
