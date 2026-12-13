import { inr, RATE_LABELS, type RateKey, type RateMap } from "./pricing";

/**
 * Sanity checks for rates typed into the admin, to catch typing slips (a missing digit, a per-gram
 * figure in a per-10 g box, 22K and 24K swapped) before customers see them.
 * These are WARNINGS: the admin can still save after confirming — the shop's figure always wins.
 */

/** Plausible bounds. Gold: ₹ per 10 g. Silver: ₹ per kg. Wide on purpose so real market moves never trip them. */
export const RATE_BOUNDS: Record<"GOLD" | "SILVER", { min: number; max: number }> = {
  GOLD: { min: 30_000, max: 5_00_000 },
  SILVER: { min: 30_000, max: 10_00_000 },
};

/** A change bigger than this from the last saved rate is flagged (gold/silver rarely move 15% in a day). */
export const MAX_DAILY_CHANGE = 0.15;

/** Purity of each gold rate relative to 24K, with the tolerance allowed around it. */
const KARAT: Partial<Record<RateKey, number>> = { GOLD_24K: 24, GOLD_22K: 22, GOLD_20K: 20, GOLD_18K: 18 };
const RATIO_TOLERANCE = 0.12;

const pct = (n: number) => `${Math.round(Math.abs(n) * 100)}%`;
const label = (k: RateKey) => RATE_LABELS[k].en;

/**
 * @param next    rates being saved now (only the boxes that were filled in)
 * @param current rates already saved
 * @returns one message per rate box that looks wrong (empty object = all fine)
 */
export function rateWarnings(next: Partial<RateMap>, current: Partial<RateMap>): Partial<Record<RateKey, string>> {
  const out: Partial<Record<RateKey, string>> = {};
  const add = (k: RateKey, msg: string) => {
    out[k] = out[k] ? `${out[k]} ${msg}` : msg;
  };
  const merged: Partial<RateMap> = { ...current, ...next };
  /** Rates outside the believable range are already flagged; comparing other rates against them only confuses. */
  const inRange = (k: RateKey) => {
    const v = merged[k];
    const { min, max } = RATE_BOUNDS[k === "SILVER" ? "SILVER" : "GOLD"];
    return v != null && v >= min && v <= max;
  };

  for (const [k, v] of Object.entries(next) as [RateKey, number][]) {
    if (!v) continue;
    const metal = k === "SILVER" ? "SILVER" : "GOLD";
    const { min, max } = RATE_BOUNDS[metal];
    const unit = RATE_LABELS[k].unit;

    // 1. Outside a believable range (usually a missing or extra digit, or a per-gram figure).
    if (v < min) add(k, `${inr(v)} ${unit} looks too low — check for a missing digit${metal === "GOLD" ? " (gold is entered per 10 g, not per gram)" : " (silver is entered per kg)"}.`);
    else if (v > max) add(k, `${inr(v)} ${unit} looks too high — check for an extra digit.`);

    // 2. A big jump from the last saved rate.
    const prev = current[k];
    if (prev && Math.abs(v - prev) / prev > MAX_DAILY_CHANGE) {
      add(k, `That is ${pct((v - prev) / prev)} ${v > prev ? "higher" : "lower"} than the last saved rate (${inr(prev)}).`);
    }
  }

  // 3. Gold purities must make sense against each other: 22K ≈ 92% of 24K, 20K ≈ 83%, 18K ≈ 75%.
  const r24 = merged.GOLD_24K;
  if (r24 && inRange("GOLD_24K")) {
    for (const k of ["GOLD_22K", "GOLD_20K", "GOLD_18K"] as RateKey[]) {
      const v = merged[k];
      if (!v || !inRange(k) || !(k in next || "GOLD_24K" in next)) continue; // only pairs touched by this save
      const expected = (r24 * KARAT[k]!) / 24;
      if (Math.abs(v - expected) / expected > RATIO_TOLERANCE) {
        const target: RateKey = k in next ? k : "GOLD_24K";
        add(
          target,
          `${label(k)} (${inr(v)}) should be about ${Math.round((KARAT[k]! / 24) * 100)}% of 24K (${inr(r24)}), i.e. around ${inr(Math.round(expected / 10) * 10)}.`,
        );
      }
    }
  }
  // 4. Without a 24K rate, at least the order must be right: 22K > 20K > 18K.
  const order: RateKey[] = ["GOLD_24K", "GOLD_22K", "GOLD_20K", "GOLD_18K"];
  for (let i = 0; i < order.length - 1; i++) {
    for (let j = i + 1; j < order.length; j++) {
      const hi = order[i], lo = order[j];
      const a = merged[hi], b = merged[lo];
      if (a && b && b >= a && inRange(hi) && inRange(lo) && (hi in next || lo in next)) {
        const target: RateKey = lo in next ? lo : hi;
        if (!out[target]?.includes("should be about")) add(target, `${label(lo)} (${inr(b)}) is not lower than ${label(hi)} (${inr(a)}) — higher purity should cost more.`);
      }
    }
  }
  return out;
}
