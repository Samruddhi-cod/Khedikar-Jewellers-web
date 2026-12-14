import test from "node:test";
import assert from "node:assert/strict";
import { computeBreakdown, priceProduct, rateKeyFor, ratePerGram } from "../src/lib/pricing";
import { whatsappLink } from "../src/lib/whatsapp";
import { calcSchema } from "../src/lib/validation";

test("per-gram conversion: gold per 10g, silver per kg", () => {
  assert.equal(ratePerGram("GOLD_22K", 70000), 7000);
  assert.equal(ratePerGram("SILVER", 90000), 90);
});

test("calculator formula matches spec", () => {
  // 22K at 70,000/10g => 7,000/g; 10 g => 70,000; 10% making => 7,000; GST 3% of 77,000 => 2,310
  const b = computeBreakdown({ key: "GOLD_22K", rate: 70000, weight: 10, makingPercent: 10, gstPercent: 3 });
  assert.equal(b.metal, 70000);
  assert.equal(b.making, 7000);
  assert.equal(b.gst, 2310);
  assert.equal(b.total, 79310);
});

test("rate key mapping", () => {
  assert.equal(rateKeyFor("GOLD", 22), "GOLD_22K");
  assert.equal(rateKeyFor("GOLD", 20), "GOLD_20K");
  assert.equal(rateKeyFor("GOLD", 14), null);
  assert.equal(rateKeyFor("SILVER", null), "SILVER");
});

/** GST only, no hallmarking — keeps the arithmetic of the older cases simple. */
const C = { gstPercent: 3, hallmarkCharge: 0, hallmarkGstPercent: 18 };
const base = { metalType: "GOLD" as const, purityKarat: 22, weightGrams: 10, makingChargeType: "PERCENT" as const, makingCharge: 10, fixedPrice: null };

test("product is priced from rate + weight + making", () => {
  const p = priceProduct(base, { GOLD_22K: 70000 }, C);
  assert.equal(p.status, "priced");
  if (p.status === "priced") assert.equal(p.total, 79310);
});

test("missing data yields price on request — never an invented price", () => {
  assert.deepEqual(priceProduct({ ...base, weightGrams: null }, { GOLD_22K: 70000 }, C), { status: "on_request", reason: "no_weight" });
  assert.deepEqual(priceProduct({ ...base, makingCharge: null }, { GOLD_22K: 70000 }, C), { status: "on_request", reason: "no_making" });
  assert.deepEqual(priceProduct(base, {}, C), { status: "on_request", reason: "no_rate" });
});

test("flat making charge and fixed price", () => {
  const f = priceProduct({ ...base, makingChargeType: "FLAT", makingCharge: 5000 }, { GOLD_22K: 70000 }, C);
  assert.equal(f.status === "priced" && f.total, Math.round((70000 + 5000) * 1.03));
  const x = priceProduct({ ...base, fixedPrice: 1234 }, {}, C);
  assert.equal(x.status === "priced" && x.total, 1234);
});

test("estimate bill: gold price, GST, making, then hallmarking (₹75 + 18% GST)", () => {
  const cfg = { gstPercent: 3, hallmarkCharge: 75, hallmarkGstPercent: 18 };
  const p = priceProduct(base, { GOLD_22K: 70000 }, cfg);
  assert.equal(p.status, "priced");
  if (p.status !== "priced" || !p.breakdown) return;
  const b = p.breakdown;
  // Order of the bill object = order shown on the site.
  assert.deepEqual(Object.keys(b).filter((k) => ["metal", "gst", "making", "hallmark"].includes(k)), ["metal", "gst", "making", "hallmark"]);
  assert.equal(b.metal, 70000);
  assert.equal(b.gst, 2310);
  assert.equal(b.making, 7000);
  assert.deepEqual(b.hallmark, { pieces: 1, perPiece: 75, gstPercent: 18, charge: 75, gst: 13.5, total: 88.5 });
  assert.equal(b.total, 79398.5);
  assert.equal(p.total, 79399);
});

test("hallmarking is charged on each piece", () => {
  const b = computeBreakdown({ key: "GOLD_22K", rate: 70000, weight: 20, makingPercent: 10, gstPercent: 3, hallmark: { charge: 75, gstPercent: 18, pieces: 2 } });
  assert.deepEqual(b.hallmark, { pieces: 2, perPiece: 75, gstPercent: 18, charge: 150, gst: 27, total: 177 });
  assert.equal(b.total, 140000 + 4620 + 14000 + 177);
  assert.equal(calcSchema.safeParse({ metal: "GOLD_22K", weight: 5, makingPercent: 5, gstPercent: 3, pieces: 0 }).success, false);
  assert.equal(calcSchema.safeParse({ metal: "GOLD_22K", weight: 5, makingPercent: 5, gstPercent: 3, pieces: 1.5 }).success, false);
});

test("hallmarking applies to gold only, and 0 turns it off", () => {
  const cfg = { gstPercent: 3, hallmarkCharge: 75, hallmarkGstPercent: 18 };
  const silver = priceProduct({ ...base, metalType: "SILVER", purityKarat: null, weightGrams: 100 }, { SILVER: 90000 }, cfg);
  assert.equal(silver.status === "priced" && silver.breakdown?.hallmark, null);
  const off = priceProduct(base, { GOLD_22K: 70000 }, { ...cfg, hallmarkCharge: 0 });
  assert.equal(off.status === "priced" && off.total, 79310);
});

test("calculator input validation", () => {
  assert.equal(calcSchema.safeParse({ metal: "GOLD_22K", weight: 0, makingPercent: 5, gstPercent: 3 }).success, false);
  assert.equal(calcSchema.safeParse({ metal: "GOLD_22K", weight: 5, makingPercent: 101, gstPercent: 3 }).success, false);
  assert.equal(calcSchema.safeParse({ metal: "PLATINUM", weight: 5, makingPercent: 5, gstPercent: 3 }).success, false);
  assert.equal(calcSchema.safeParse({ metal: "SILVER", weight: "12.5", makingPercent: "8", gstPercent: "3" }).success, true);
});

test("whatsapp link uses the configured number only", () => {
  assert.equal(whatsappLink(null, "hi"), null);
  assert.equal(whatsappLink("", "hi"), null);
  assert.equal(whatsappLink("98765 43210", "hi there"), "https://wa.me/919876543210?text=hi%20there");
});

test("silver making charge is per gram (₹100/g: 1 g = ₹100, 2 g = ₹200)", () => {
  for (const [w, expected] of [[1, 100], [2, 200], [12.5, 1250]] as const) {
    const b = computeBreakdown({ key: "SILVER", rate: 90000, weight: w, makingPerGram: 100, gstPercent: 3 });
    assert.equal(b.making, expected);
    assert.equal(b.makingPerGram, 100);
    assert.equal(b.makingPercent, null);
    // GST on (metal + making); metal = 90 ₹/g × w
    assert.equal(b.gst, Math.round((90 * w + expected) * 0.03 * 100) / 100);
    assert.equal(b.total, Math.round((90 * w + expected + b.gst) * 100) / 100);
  }
  assert.equal(calcSchema.safeParse({ metal: "SILVER", weight: 2, makingPerGram: "100", gstPercent: 3 }).success, true);
  assert.equal(calcSchema.safeParse({ metal: "SILVER", weight: 2, gstPercent: 3 }).success, false, "needs a making charge");
  assert.equal(calcSchema.safeParse({ metal: "SILVER", weight: 2, makingPerGram: -5, gstPercent: 3 }).success, false);
  assert.equal(calcSchema.safeParse({ metal: "GOLD_22K", weight: 2, makingPerGram: 100, gstPercent: 3 }).success, false, "gold still needs %");
});
