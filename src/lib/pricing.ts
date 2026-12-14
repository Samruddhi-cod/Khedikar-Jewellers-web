/**
 * Pure pricing logic (no database access) — shared by the product pages, cart,
 * checkout and the calculator, and covered by tests/pricing.test.ts.
 *
 *   Metal price  = rate per gram × weight
 *   GST          = (Metal + Making) × GST% / 100
 *   Making       = Metal × making% / 100   (or ₹ per gram × weight, e.g. silver; or a flat rupee amount)
 *   Hallmarking  = pieces × (charge + charge × hallmark GST% / 100)   (per gold piece)
 *   Final        = Metal + GST + Making + Hallmarking
 */
export type RateKey = "GOLD_24K" | "GOLD_22K" | "GOLD_20K" | "GOLD_18K" | "SILVER";

/** Rates as stored: gold = ₹ per 10 g, silver = ₹ per kg. */
export type RateMap = Partial<Record<RateKey, number>>;

export const RATE_LABELS: Record<RateKey, { en: string; mr: string; unit: string }> = {
  GOLD_24K: { en: "Gold 24K", mr: "सोने २४ कॅरेट", unit: "per 10 g" },
  GOLD_22K: { en: "Gold 22K", mr: "सोने २२ कॅरेट", unit: "per 10 g" },
  GOLD_20K: { en: "Gold 20K", mr: "सोने २० कॅरेट", unit: "per 10 g" },
  GOLD_18K: { en: "Gold 18K", mr: "सोने १८ कॅरेट", unit: "per 10 g" },
  SILVER: { en: "Silver", mr: "चांदी", unit: "per kg" },
};

export const RATE_KEYS: RateKey[] = ["GOLD_24K", "GOLD_22K", "GOLD_20K", "GOLD_18K", "SILVER"];

export function ratePerGram(key: RateKey, rate: number): number {
  return key === "SILVER" ? rate / 1000 : rate / 10;
}

export function rateKeyFor(metal: "GOLD" | "SILVER" | "OTHER", karat?: number | null): RateKey | null {
  if (metal === "SILVER") return "SILVER";
  if (metal === "GOLD") {
    if (karat === 24) return "GOLD_24K";
    if (karat === 22) return "GOLD_22K";
    if (karat === 20) return "GOLD_20K";
    if (karat === 18) return "GOLD_18K";
  }
  return null;
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * Hallmarking is charged per piece: each gold piece gets the flat charge (e.g. ₹75) plus GST on it (e.g. 18%).
 * `charge`, `gst` and `total` are for all pieces together.
 */
export type HallmarkLine = { pieces: number; perPiece: number; gstPercent: number; charge: number; gst: number; total: number };

/**
 * Estimate bill, in the order shown to customers:
 *   1. Gold/silver value at today's rate
 *   2. GST (on metal value + making charge)
 *   3. Making charges
 *   4. Hallmarking (charge + GST on it) — gold only
 */
export type Breakdown = {
  ratePerGram: number;
  weight: number;
  metal: number;
  gstPercent: number;
  gst: number;
  makingPercent: number | null;
  /** Set when making is charged per gram (₹/g × weight), e.g. silver in the calculator. */
  makingPerGram: number | null;
  making: number;
  hallmark: HallmarkLine | null;
  total: number;
};

/** Shop-wide pricing settings (editable in Admin → Shop information). */
export type PricingConfig = { gstPercent: number; hallmarkCharge: number; hallmarkGstPercent: number };

export function hallmarkLine(perPiece: number, gstPercent: number, pieces = 1): HallmarkLine | null {
  const n = Math.max(1, Math.floor(pieces));
  if (!(perPiece > 0)) return null;
  const gstEach = r2((perPiece * gstPercent) / 100); // GST worked out on each piece individually
  return { pieces: n, perPiece: r2(perPiece), gstPercent, charge: r2(perPiece * n), gst: r2(gstEach * n), total: r2((perPiece + gstEach) * n) };
}

export function computeBreakdown(args: {
  key: RateKey;
  rate: number;
  weight: number;
  makingPercent?: number;
  makingFlat?: number;
  /** Making charge in ₹ per gram of metal (takes priority over makingPercent). */
  makingPerGram?: number;
  gstPercent: number;
  /** Hallmarking per piece (normally gold only). `pieces` defaults to 1. Omit/null for none. */
  hallmark?: { charge: number; gstPercent: number; pieces?: number } | null;
}): Breakdown {
  const rpg = ratePerGram(args.key, args.rate);
  const metal = rpg * args.weight;
  const making =
    args.makingFlat != null ? args.makingFlat
    : args.makingPerGram != null ? args.makingPerGram * args.weight
    : (metal * (args.makingPercent ?? 0)) / 100;
  const gst = ((metal + making) * args.gstPercent) / 100;
  const hallmark = args.hallmark ? hallmarkLine(args.hallmark.charge, args.hallmark.gstPercent, args.hallmark.pieces ?? 1) : null;
  return {
    ratePerGram: r2(rpg),
    weight: args.weight,
    metal: r2(metal),
    gstPercent: args.gstPercent,
    gst: r2(gst),
    makingPercent: args.makingFlat != null || args.makingPerGram != null ? null : (args.makingPercent ?? 0),
    makingPerGram: args.makingFlat == null && args.makingPerGram != null ? args.makingPerGram : null,
    making: r2(making),
    hallmark,
    total: r2(metal + gst + making + (hallmark?.total ?? 0)),
  };
}

export type PriceableProduct = {
  metalType: "GOLD" | "SILVER" | "OTHER";
  purityKarat: number | null;
  weightGrams: number | null;
  makingChargeType: "PERCENT" | "FLAT";
  makingCharge: number | null;
  fixedPrice: number | null;
};

export type ProductPrice =
  | { status: "priced"; total: number; breakdown: Breakdown | null; rateUsed: number | null; fixed: boolean }
  | { status: "on_request"; reason: "no_weight" | "no_making" | "no_rate" | "unsupported_metal" };

export function priceProduct(p: PriceableProduct, rates: RateMap, cfg: PricingConfig): ProductPrice {
  if (p.fixedPrice != null && p.fixedPrice > 0) {
    // A fixed price is the final, all-inclusive amount set by the shop.
    return { status: "priced", total: Math.round(p.fixedPrice), breakdown: null, rateUsed: null, fixed: true };
  }
  const key = rateKeyFor(p.metalType, p.purityKarat);
  if (!key) return { status: "on_request", reason: "unsupported_metal" };
  if (!p.weightGrams || p.weightGrams <= 0) return { status: "on_request", reason: "no_weight" };
  if (p.makingCharge == null) return { status: "on_request", reason: "no_making" };
  const rate = rates[key];
  if (!rate || rate <= 0) return { status: "on_request", reason: "no_rate" };
  const b = computeBreakdown({
    key,
    rate,
    weight: p.weightGrams,
    makingPercent: p.makingChargeType === "PERCENT" ? p.makingCharge : undefined,
    makingFlat: p.makingChargeType === "FLAT" ? p.makingCharge : undefined,
    gstPercent: cfg.gstPercent,
    hallmark: p.metalType === "GOLD" ? { charge: cfg.hallmarkCharge, gstPercent: cfg.hallmarkGstPercent } : null,
  });
  return { status: "priced", total: Math.round(b.total), breakdown: b, rateUsed: rate, fixed: false };
}

export const ON_REQUEST_TEXT: Record<string, string> = {
  no_weight: "Price on request",
  no_making: "Price on request",
  no_rate: "Rate not available — contact the shop",
  unsupported_metal: "Price on request",
};

/** Rupee formatting, Indian digit grouping. */
export function inr(n: number, digits = 0): string {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
