import { route, ok, ApiError } from "@/lib/server/api";
import { ratesSchema } from "@/lib/validation";
import { getRates, updateRates } from "@/lib/server/rates";
import { rateWarnings } from "@/lib/rate-checks";
import type { RateKey } from "@/lib/pricing";
import { revalidatePath } from "next/cache";

export const POST = route({ auth: "admin", limit: [30, 60] }, async ({ admin, body }) => {
  const { note, confirmWarnings, ...values } = await body(ratesSchema);
  // Catch typing slips before customers see them; the admin can confirm and save anyway.
  const warnings = rateWarnings(values, (await getRates()).rates);
  if (Object.keys(warnings).length > 0 && !confirmWarnings) {
    throw new ApiError(409, "Some rates look unusual. Please check them, or confirm they are correct.", warnings as Record<RateKey, string>);
  }
  await updateRates(admin.id, values, note);
  revalidatePath("/", "layout");
  return ok();
});
