import { route, ok, ApiError } from "@/lib/server/api";
import { getRates } from "@/lib/server/rates";
import { getShop } from "@/lib/server/settings";
import { computeBreakdown } from "@/lib/pricing";
import { calcSchema } from "@/lib/validation";

/** Estimate using the latest rates stored in the database. */
export const POST = route({ limit: [60, 60] }, async ({ body }) => {
  const d = await body(calcSchema);
  const [snap, shop] = await Promise.all([getRates(), getShop()]);
  const row = snap.byKey[d.metal];
  if (!row) throw new ApiError(409, "Today's rate has not been entered yet. Please contact the shop for the current rate.");
  const breakdown = computeBreakdown({
    key: d.metal,
    rate: row.rate,
    weight: d.weight,
    // Silver: ₹ per gram × weight. Gold: % of metal value.
    ...(d.metal === "SILVER" && d.makingPerGram != null ? { makingPerGram: d.makingPerGram } : { makingPercent: d.makingPercent ?? 0 }),
    gstPercent: d.gstPercent,
    hallmark: d.includeHallmark && d.metal !== "SILVER" ? { charge: shop.hallmarkCharge, gstPercent: shop.hallmarkGstPercent, pieces: d.pieces } : null,
  });
  return ok({ breakdown, rate: row.rate, rateUpdatedAt: row.updatedAt, rateIsToday: row.isToday });
});
