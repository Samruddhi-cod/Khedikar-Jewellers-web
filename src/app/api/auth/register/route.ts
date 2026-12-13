import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { createSession, hashPassword } from "@/lib/server/auth";
import { registerSchema } from "@/lib/validation";

export const POST = route({ limit: [8, 600] }, async ({ body }) => {
  const d = await body(registerSchema);
  if (await db.user.findUnique({ where: { email: d.email } })) {
    throw new ApiError(409, "An account with this email already exists. Try logging in.", { email: "Already registered" });
  }
  const user = await db.user.create({
    data: { name: d.name, email: d.email, phone: d.phone ?? null, passwordHash: await hashPassword(d.password), cart: { create: {} }, wishlist: { create: {} } },
  });
  await createSession("customer", user.id);
  return ok({ user: { id: user.id, name: user.name, email: user.email } }, 201);
});
