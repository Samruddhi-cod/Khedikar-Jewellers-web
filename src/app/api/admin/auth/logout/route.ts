import { route, ok } from "@/lib/server/api";
import { destroySession } from "@/lib/server/auth";
import { clearPending } from "@/lib/server/admin-otp";

/** Ends the admin session and any half-finished (code not yet entered) sign-in. */
export const POST = route({}, async () => {
  await destroySession("admin");
  await clearPending();
  return ok();
});
