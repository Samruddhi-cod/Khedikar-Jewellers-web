import { NextResponse } from "next/server";
import { route, ok, ApiError } from "@/lib/server/api";
import { OtpError, resendChallenge } from "@/lib/server/admin-otp";
import { EmailError } from "@/lib/server/email";

/** Send a fresh code for the sign-in in progress (60 s cooldown, limited number of resends). */
export const POST = route({ limit: [10, 300] }, async () => {
  try {
    return ok(await resendChallenge());
  } catch (e) {
    if (e instanceof OtpError) {
      if (e.retryAfter) return NextResponse.json({ error: e.message, retryAfter: e.retryAfter }, { status: 429 });
      throw new ApiError(e.status, e.message);
    }
    if (e instanceof EmailError) {
      console.error(`[admin-otp] resend email failed: ${e.reason}`);
      throw new ApiError(503, "We couldn't send the email. Please log in again in a minute.");
    }
    throw e;
  }
});
