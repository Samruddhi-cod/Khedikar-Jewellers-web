import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { createSession } from "@/lib/server/auth";
import { otpSchema } from "@/lib/validation";
import { OtpError, verifyChallenge } from "@/lib/server/admin-otp";

/** Admin login, step 2 of 2: check the emailed code, then (and only then) create the admin session. */
export const POST = route({ limit: [30, 300] }, async ({ body }) => {
  const { code } = await body(otpSchema);
  let adminId: string;
  try {
    adminId = await verifyChallenge(code);
  } catch (e) {
    if (e instanceof OtpError) throw new ApiError(e.status, e.message);
    throw e;
  }
  await db.admin.update({ where: { id: adminId }, data: { lastLoginAt: new Date() } });
  await createSession("admin", adminId);
  return ok();
});
