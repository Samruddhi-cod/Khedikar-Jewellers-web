import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { createSession, dummyHash, verifyPassword } from "@/lib/server/auth";
import { loginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/server/rate-limit";

export const POST = route({ limit: [20, 300] }, async ({ body }) => {
  const d = await body(loginSchema);
  // Per-account throttle on top of the per-IP one, to blunt credential stuffing.
  if (!rateLimit(`login:${d.email}`, 8, 15 * 60_000).ok) throw new ApiError(429, "Too many attempts for this account. Try again in a few minutes.");
  const user = await db.user.findUnique({ where: { email: d.email } });
  const valid = await verifyPassword(d.password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !valid) throw new ApiError(401, "Incorrect email or password");
  if (!user.isActive) throw new ApiError(403, "This account has been deactivated. Please contact the shop.");
  await createSession("customer", user.id);
  return ok({ user: { id: user.id, name: user.name, email: user.email } });
});
