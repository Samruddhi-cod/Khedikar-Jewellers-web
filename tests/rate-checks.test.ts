import test from "node:test";
import assert from "node:assert/strict";
import { rateWarnings } from "../src/lib/rate-checks";

const good = { GOLD_24K: 128250, GOLD_22K: 119250, GOLD_20K: 107500, GOLD_18K: 98740, SILVER: 157000 };

test("normal rates pass with no warnings", () => {
  assert.deepEqual(rateWarnings(good, {}), {});
  assert.deepEqual(rateWarnings({ GOLD_24K: 130000, GOLD_22K: 120500 }, good), {}, "small daily move is fine");
});

test("catches the slips that reached the live site", () => {
  // Rates actually entered by mistake: missing digits, and 20K above 24K.
  const w = rateWarnings({ GOLD_24K: 4569, GOLD_22K: 21896, GOLD_20K: 148752, GOLD_18K: 1506, SILVER: 1863 }, good);
  for (const k of ["GOLD_24K", "GOLD_22K", "GOLD_20K", "GOLD_18K", "SILVER"] as const) assert.ok(w[k], `${k} should be flagged`);
  assert.match(w.GOLD_24K!, /too low/);
  assert.match(w.SILVER!, /per kg/);
  assert.match(w.GOLD_20K!, /38% higher than the last saved rate/);
  assert.doesNotMatch(w.GOLD_24K!, /should be about/, "no purity advice based on a mistyped 24K");
});

test("20K above 24K is caught when 24K is believable", () => {
  const w = rateWarnings({ GOLD_20K: 148752 }, good);
  assert.match(w.GOLD_20K!, /about 83% of 24K/);
});

test("big jump from the last saved rate is flagged", () => {
  const w = rateWarnings({ GOLD_22K: 150000 }, good);
  assert.match(w.GOLD_22K!, /26% higher than the last saved rate/);
});

test("purity order is checked even without 24K", () => {
  const w = rateWarnings({ GOLD_18K: 115000 }, { GOLD_22K: 110000 });
  assert.match(w.GOLD_18K!, /not lower than Gold 22K/);
});

test("first-ever rates (nothing saved yet) only use range and purity checks", () => {
  assert.deepEqual(rateWarnings({ GOLD_22K: 119250 }, {}), {});
  assert.ok(rateWarnings({ GOLD_22K: 11925 }, {}).GOLD_22K);
});
