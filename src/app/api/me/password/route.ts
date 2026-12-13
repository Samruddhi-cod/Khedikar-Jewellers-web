import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { hashPassword, verifyPassword } from "@/lib/server/auth";
import { passwordChangeSchema } from "@/lib/validation";

export const PUT = route({ auth: "customer", limit: [6, 600] }, async ({ user, body }) => {
  const d = await body(passwordChangeSchema);
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(d.current, row.passwordHash))) throw new ApiError(400, "Current password is incorrect", { current: "Incorrect" });
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(d.next) } });
  return ok();
});
