import { route, ok, ApiError } from "@/lib/server/api";
import { db } from "@/lib/server/db";
import { dummyHash, verifyPassword } from "@/lib/server/auth";
import { adminLoginSchema } from "@/lib/validation";
import { rateLimit } from "@/lib/server/rate-limit";
import { OtpError, startChallenge, maskEmail, OTP_RESEND_COOLDOWN_MS } from "@/lib/server/admin-otp";
import { EmailError } from "@/lib/server/email";

/**
 * Admin login, step 1 of 2. A correct password does NOT log in: it emails a 6-digit code and
 * sets a short-lived pending cookie. The admin session is created only by /api/admin/auth/otp/verify.
 */
export const POST = route({ limit: [15, 300] }, async ({ body }) => {
  const d = await body(adminLoginSchema);
  if (!rateLimit(`admin-login:${d.email}`, 6, 15 * 60_000).ok) throw new ApiError(429, "Too many attempts. Try again in a few minutes.");
  const admin = await db.admin.findUnique({ where: { email: d.email } });
  const valid = await verifyPassword(d.password, admin?.passwordHash ?? (await dummyHash()));
  if (!admin || !valid || !admin.isActive) throw new ApiError(401, "Incorrect email or password");

  try {
    await startChallenge(admin);
  } catch (e) {
    if (e instanceof OtpError) throw new ApiError(e.status, e.message);
    if (e instanceof EmailError) {
      console.error(`[admin-otp] code email failed: ${e.reason}`);
      throw new ApiError(503, "We couldn't send the sign-in code email. Please try again in a minute.");
    }
    throw e;
  }
  return ok({ otpRequired: true, maskedEmail: maskEmail(admin.email), resendIn: OTP_RESEND_COOLDOWN_MS / 1000 });
});
