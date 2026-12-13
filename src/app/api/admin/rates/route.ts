import { route, ok } from "@/lib/server/api";
import { ratesSchema } from "@/lib/validation";
import { updateRates } from "@/lib/server/rates";
import { revalidatePath } from "next/cache";

export const POST = route({ auth: "admin", limit: [30, 60] }, async ({ admin, body }) => {
  const { note, ...values } = await body(ratesSchema);
  await updateRates(admin.id, values, note);
  revalidatePath("/", "layout");
  return ok();
});
