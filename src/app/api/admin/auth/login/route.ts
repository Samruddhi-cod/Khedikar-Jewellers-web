import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { createSession, dummyHash, verifyPassword } from "@/lib/server/auth";
import { adminLoginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/server/rate-limit";

export const POST = route({ limit: [15, 300] }, async ({ body }) => {
  const d = await body(adminLoginSchema);
  if (!rateLimit(`admin-login:${d.email}`, 6, 15 * 60_000).ok) throw new ApiError(429, "Too many attempts. Try again in a few minutes.");
  const admin = await db.admin.findUnique({ where: { email: d.email } });
  const valid = await verifyPassword(d.password, admin?.passwordHash ?? (await dummyHash()));
  if (!admin || !valid || !admin.isActive) throw new ApiError(401, "Incorrect email or password");
  await db.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await createSession("admin", admin.id);
  return ok();
});
