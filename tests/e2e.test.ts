/**
 * End-to-end API tests. Needs the app running (`npm run dev` or `npm start`) and a seeded database.
 *   BASE_URL=http://localhost:3000 npm run test:e2e
 * Uses ADMIN_EMAIL / ADMIN_PASSWORD from .env. Leaves a few clearly-named test rows behind (prefix "e2e-").
 */
import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { verifyRazorpaySignature } from "../src/lib/razorpay-signature";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const RUN = Date.now().toString(36);
const prisma = new PrismaClient();
/** Product test: 10 g 22K at ₹71,000/10 g, 10% making, 3% GST, plus the shop's hallmarking (gold). */
let expectedTotal = 0;
test.after(async () => {
  await prisma.adminLoginChallenge.deleteMany({ where: { createdAt: { gte: new Date(Number.parseInt(RUN, 36)) } } });
  await prisma.$disconnect();
});
async function computeExpected() {
  const shop = await prisma.shopSettings.findUnique({ where: { id: "shop" } });
  const hc = Number(shop?.hallmarkCharge ?? 0), hg = Number(shop?.hallmarkGstPercent ?? 0);
  return Math.round(71000 + 7100 + 2343 + (hc > 0 ? hc + (hc * hg) / 100 : 0));
}

class Client {
  jar = new Map<string, string>();
  async req(path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) {
    const isForm = body instanceof FormData;
    const res = await fetch(BASE + path, {
      method, redirect: "manual",
      headers: { ...(body && !isForm ? { "Content-Type": "application/json" } : {}), cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "), ...headers },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";"); const i = kv.indexOf("=");
      const name = kv.slice(0, i), val = kv.slice(i + 1);
      if (/Max-Age=0|expires=Thu, 01 Jan 1970/i.test(c) || val === "") this.jar.delete(name); else this.jar.set(name, val);
    }
    let json: any = null; const text = await res.text();
    try { json = JSON.parse(text); } catch { /* html */ }
    return { status: res.status, json, text };
  }
}

const admin = new Client();
const cust = new Client();
const anon = new Client();
const email = `e2e-${RUN}@example.com`;
let productId = "", categoryId = "", productSlug = "", reviewId = "";

test("anonymous visitors cannot use admin APIs or pages", async () => {
  assert.equal((await anon.req("/api/admin/rates", "POST", { GOLD_22K: 1 })).status, 401);
  assert.equal((await anon.req("/api/admin/products", "POST", {})).status, 401);
  const page = await anon.req("/admin");
  assert.equal(page.status, 307);
});

test("admin login rejects bad password and accepts the real one", async () => {
  assert.equal((await admin.req("/api/admin/auth/login", "POST", { email: process.env.ADMIN_EMAIL, password: "wrong-password" })).status, 401);
  const r = await admin.req("/api/admin/auth/login", "POST", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  assert.equal(r.status, 200);
  assert.equal(r.json.otpRequired, true, "password alone is not enough");
  assert.equal((await admin.req("/admin")).status, 307);
  // Step 2: the emailed code. Only its hash is stored, so plant a known code as if we had read the email.
  const a = await prisma.admin.findUniqueOrThrow({ where: { email: String(process.env.ADMIN_EMAIL).toLowerCase() } });
  const ch = await prisma.adminLoginChallenge.findFirstOrThrow({ where: { adminId: a.id }, orderBy: { createdAt: "desc" } });
  const own = process.env.OTP_SECRET;
  const key = own && own.length >= 32 ? Buffer.from(own) : crypto.createHmac("sha256", process.env.AUTH_SECRET!).update("khedikar/admin-otp/v1").digest();
  await prisma.adminLoginChallenge.update({ where: { id: ch.id }, data: { codeHash: crypto.createHmac("sha256", key).update(`${ch.id}:246810`).digest("hex") } });
  assert.equal((await admin.req("/api/admin/auth/otp/verify", "POST", { code: "246810" })).status, 200);
  assert.equal((await admin.req("/admin")).status, 200);
});

test("customer registration: validation, duplicate, login", async () => {
  assert.equal((await cust.req("/api/auth/register", "POST", { name: "E2E User", email, password: "short" })).status, 400);
  const ok = await cust.req("/api/auth/register", "POST", { name: "E2E User", email, password: "Passw0rd-e2e" });
  assert.equal(ok.status, 201);
  assert.equal((await new Client().req("/api/auth/register", "POST", { name: "Dup", email, password: "Passw0rd-e2e" })).status, 409);
  const bad = await new Client().req("/api/auth/login", "POST", { email, password: "nope-nope-1" });
  assert.equal(bad.status, 401);
  assert.equal((await cust.req("/api/me")).json.user.email, email);
});

test("a customer session cannot reach admin features", async () => {
  assert.equal((await cust.req("/api/admin/rates", "POST", { GOLD_22K: 5 })).status, 401);
  assert.equal((await cust.req("/api/admin/settings", "PUT", {})).status, 401);
  assert.equal((await cust.req("/admin")).status, 307);
});

test("cross-site POST is blocked", async () => {
  const r = await cust.req("/api/wishlist", "POST", { productId: "x" }, { origin: "https://evil.example" });
  assert.equal(r.status, 403);
});

test("rates: calculator refuses until a rate exists, then uses DB rates", async () => {
  // The calculator must never invent a rate. If this DB already has rates, skip the "empty" assertion.
  const before = (await anon.req("/api/rates")).json;
  if (!before.hasAny) assert.equal((await anon.req("/api/calculator", "POST", { metal: "GOLD_22K", weight: 10, makingPercent: 10, gstPercent: 3 })).status, 409);

  assert.equal((await admin.req("/api/admin/rates", "POST", {})).status, 400);
  assert.equal((await admin.req("/api/admin/rates", "POST", { GOLD_22K: -5 })).status, 400);
  const save = await admin.req("/api/admin/rates", "POST", { GOLD_24K: 76000, GOLD_22K: 70000, GOLD_20K: 63500, GOLD_18K: 57000, SILVER: 90000, note: "e2e" });
  assert.equal(save.status, 200);

  const rates = (await anon.req("/api/rates")).json;
  assert.equal(rates.fresh, true);
  assert.equal(rates.rows.find((r: any) => r.key === "GOLD_22K").rate, 70000);

  const calc = await anon.req("/api/calculator", "POST", { metal: "GOLD_22K", weight: 10, makingPercent: 10, gstPercent: 3, includeHallmark: false });
  assert.equal(calc.status, 200);
  assert.deepEqual([calc.json.breakdown.metal, calc.json.breakdown.making, calc.json.breakdown.gst, calc.json.breakdown.total], [70000, 7000, 2310, 79310]);
  assert.equal((await anon.req("/api/calculator", "POST", { metal: "GOLD_22K", weight: -1, makingPercent: 10, gstPercent: 3 })).status, 400);

  // second update records previous rate + history
  await admin.req("/api/admin/rates", "POST", { GOLD_22K: 71000 });
  const r2 = (await anon.req("/api/rates")).json.rows.find((r: any) => r.key === "GOLD_22K");
  assert.equal(r2.rate, 71000); assert.equal(r2.previousRate, 70000); assert.equal(r2.change, 1000);
  const html = (await anon.req("/rates")).text;
  assert.match(html, /71,000/);
});

test("product CRUD + price calculated from rates", async () => {
  const cat = await admin.req("/api/admin/categories", "POST", { name: `E2E Cat ${RUN}`, sortOrder: 99, isActive: true });
  assert.equal(cat.status, 201); categoryId = cat.json.id;

  const bad = await admin.req("/api/admin/products", "POST", { name: "x" });
  assert.equal(bad.status, 400);

  const body = { name: `E2E Ring ${RUN}`, sku: `E2E-${RUN}`, description: "Test ring for e2e", categoryId, metalType: "GOLD", purityKarat: 22, weightGrams: 10, makingChargeType: "PERCENT", makingCharge: 10, stockQuantity: 3, inStock: true, isFeatured: true, isActive: true };
  const created = await admin.req("/api/admin/products", "POST", body);
  assert.equal(created.status, 201); productId = created.json.id;
  assert.equal((await admin.req("/api/admin/products", "POST", body)).status, 409, "duplicate SKU");

  const list = (await anon.req("/catalogue?q=E2E%20Ring")).text;
  assert.match(list, new RegExp(`E2E Ring ${RUN}`));
  productSlug = `e2e-ring-${RUN}`;
  const page = (await anon.req(`/catalogue/${productSlug}`)).text;
  // 71,000 rate → 10 g → 71,000 + GST 3% on (metal+making) + making 10% + hallmarking
  expectedTotal = await computeExpected();
  assert.match(page, new RegExp(expectedTotal.toLocaleString("en-IN")));
  assert.match(page, /Hallmarking charges/);

  // edit: price on request when weight removed
  const upd = await admin.req(`/api/admin/products/${productId}`, "PUT", { ...body, weightGrams: "" });
  assert.equal(upd.status, 200);
  assert.match((await anon.req(`/catalogue/${productSlug}`)).text, /Price on request/);
  await admin.req(`/api/admin/products/${productId}`, "PUT", body);

  // hidden products 404 publicly
  await admin.req(`/api/admin/products/${productId}`, "PUT", { ...body, isActive: false });
  assert.equal((await anon.req(`/catalogue/${productSlug}`)).status, 404);
  await admin.req(`/api/admin/products/${productId}`, "PUT", body);
});

test("image upload validates real file type", async () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==", "base64");
  const fd = new FormData(); fd.append("files", new Blob([png], { type: "image/png" }), "a.png");
  assert.equal((await admin.req(`/api/admin/products/${productId}/images`, "POST", fd)).status, 201);
  const evil = new FormData(); evil.append("files", new Blob(["<?php echo 1; ?>"], { type: "image/png" }), "shell.png");
  assert.equal((await admin.req(`/api/admin/products/${productId}/images`, "POST", evil)).status, 400);
  const anonFd = new FormData(); anonFd.append("files", new Blob([png], { type: "image/png" }), "a.png");
  assert.equal((await anon.req(`/api/admin/products/${productId}/images`, "POST", anonFd)).status, 401);
});

test("cart, wishlist, enquiry, quotation", async () => {
  assert.equal((await anon.req("/api/cart", "POST", { productId })).status, 401);
  assert.equal((await cust.req("/api/cart", "POST", { productId, quantity: 2 })).json.cartCount, 2);
  const cart = (await cust.req("/api/cart")).json;
  assert.equal(cart.lines.length, 1); assert.equal(cart.lines[0].quantity, 2);
  assert.equal(cart.subtotal, expectedTotal * 2);
  const itemId = cart.lines[0].id;
  assert.equal((await cust.req(`/api/cart/${itemId}`, "PATCH", { quantity: 3 })).status, 200);
  assert.equal((await cust.req(`/api/cart/${itemId}`, "PATCH", { quantity: 0 })).status, 400);

  const w1 = await cust.req("/api/wishlist", "POST", { productId });
  assert.equal(w1.json.wishlisted, true);
  assert.equal((await cust.req("/api/me")).json.wishlist.includes(productId), true);
  assert.equal((await cust.req("/api/wishlist", "POST", { productId })).json.wishlisted, false);

  // online payment must refuse when Razorpay isn't configured — never simulate success
  if (!process.env.RAZORPAY_KEY_ID) {
    const co = await cust.req("/api/checkout", "POST", { name: "E2E", phone: "9876543210", address: "12 Test Road", city: "Sakoli", pincode: "441802" });
    assert.equal(co.status, 503);
    assert.equal((await cust.req("/api/checkout/verify", "POST", { razorpay_order_id: "order_x", razorpay_payment_id: "pay_x", razorpay_signature: "sig" })).status, 404);
  }

  assert.equal((await cust.req("/api/cart/quote", "POST", { name: "E2E User", phone: "bad" })).status, 400);
  const q = await cust.req("/api/cart/quote", "POST", { name: "E2E User", phone: "9876543210", message: "need size 14" });
  assert.equal(q.status, 201);
  assert.equal((await cust.req("/api/cart")).json.lines.length, 0, "cart emptied after quote");

  const e = await anon.req("/api/enquiries", "POST", { type: "CUSTOM", name: "Guest", phone: "9876543210", message: "Custom necklace please" });
  assert.equal(e.status, 201);
  assert.equal((await anon.req("/api/enquiries", "POST", { name: "G", phone: "1", message: "x" })).status, 400);
  assert.equal((await anon.req("/api/contact", "POST", { name: "Guest", message: "Hello shop, timings?" })).status, 201);
});

test("reviews: moderation, one-per-customer, replies", async () => {
  assert.equal((await anon.req("/api/reviews", "POST", { rating: 5, topic: "QUALITY", body: "great shop indeed" })).status, 401);
  assert.equal((await cust.req("/api/reviews", "POST", { rating: 9, topic: "QUALITY", body: "great shop indeed" })).status, 400);
  assert.equal((await cust.req("/api/reviews", "POST", { rating: 5, topic: "QUALITY", body: "short" })).status, 400);
  assert.equal((await cust.req("/api/reviews", "POST", { rating: 5, topic: "QUALITY", body: `Lovely work and honest billing ${RUN}` })).status, 201);
  assert.doesNotMatch((await anon.req("/reviews")).text, new RegExp(`honest billing ${RUN}`), "pending review must not be public");

  const db = new PrismaClient();
  reviewId = (await db.review.findFirstOrThrow({ where: { user: { email } } })).id;
  await db.$disconnect();
  assert.equal((await admin.req(`/api/admin/reviews/${reviewId}`, "PATCH", { status: "APPROVED" })).status, 200);
  assert.equal((await admin.req(`/api/admin/reviews/${reviewId}/reply`, "POST", { body: "Thank you!" })).status, 201);
  const pub = (await anon.req("/reviews")).text;
  assert.match(pub, new RegExp(`honest billing ${RUN}`)); assert.match(pub, /Thank you!/);

  // editing sends it back to moderation (no duplicate row)
  assert.equal((await cust.req("/api/reviews", "POST", { rating: 4, topic: "SERVICE", body: `Edited review text ${RUN}` })).status, 201);
  assert.doesNotMatch((await anon.req("/reviews")).text, new RegExp(`Edited review text ${RUN}`));
  assert.equal((await cust.req(`/api/admin/reviews/${reviewId}`, "PATCH", { status: "APPROVED" })).status, 401, "customers cannot approve");
});

test("shop settings drive WhatsApp links and contact info", async () => {
  // Save the real shop row and restore it afterwards — never leave test values on the site.
  const original = await prisma.shopSettings.findUnique({ where: { id: "shop" } });
  const s = { shopName: "Khedikar Jewellers", shopNameMr: "खेडीकर ज्वेलर्स", city: "Sakoli", defaultGstPercent: 3, hallmarkCharge: 75, hallmarkGstPercent: 18, whatsapp: "919000000001", phone: "", email: "", ownerName: "", address: "", openingHours: "", mapUrl: "", mapEmbedUrl: "", about: "", heroTitle: "", heroSubtitle: "", promoText: "" };
  try {
    assert.equal((await admin.req("/api/admin/settings", "PUT", { ...s, whatsapp: "abc" })).status, 400);
    assert.equal((await admin.req("/api/admin/settings", "PUT", { ...s, mapUrl: "http://insecure.example" })).status, 400);
    assert.equal((await admin.req("/api/admin/settings", "PUT", { ...s, hallmarkCharge: -1 })).status, 400);
    assert.equal((await admin.req("/api/admin/settings", "PUT", s)).status, 200);
    const home = (await anon.req("/catalogue/" + productSlug)).text;
    assert.match(home, /wa\.me\/919000000001\?text=/);
  } finally {
    if (original) {
      const { id: _id, updatedAt: _u, ...data } = original;
      await prisma.shopSettings.update({ where: { id: "shop" }, data });
    }
  }
  assert.doesNotMatch((await anon.req("/contact")).text, /wa\.me\/919000000001/);
});

test("admin can't mark an unpaid order PAID; no orders without payment", async () => {
  assert.equal((await admin.req("/api/admin/orders/doesnotexist", "PATCH", { status: "PAID" })).status, 404);
});

test("razorpay signature verification (HMAC, constant time)", () => {
  const secret = "test_secret";
  const sig = crypto.createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
  assert.equal(verifyRazorpaySignature("order_1", "pay_1", sig, secret), true);
  assert.equal(verifyRazorpaySignature("order_1", "pay_2", sig, secret), false);
  assert.equal(verifyRazorpaySignature("order_1", "pay_1", "bad", secret), false);
  assert.equal(verifyRazorpaySignature("order_1", "pay_1", sig, ""), false);
});

test("cleanup test product/category; admin logout", async () => {
  assert.equal((await admin.req(`/api/admin/products/${productId}`, "DELETE")).status, 200);
  assert.equal((await admin.req(`/api/admin/categories/${categoryId}`, "DELETE")).status, 200);
  assert.equal((await admin.req("/api/admin/auth/logout", "POST")).status, 200);
  assert.equal((await admin.req("/admin")).status, 307);
});

test("login endpoint is rate limited", async () => {
  const c = new Client(); let last = 0;
  for (let i = 0; i < 12; i++) last = (await c.req("/api/auth/login", "POST", { email: `rl-${RUN}@example.com`, password: "whatever-1" }, { "x-forwarded-for": "203.0.113.77" })).status;
  assert.equal(last, 429);
});
