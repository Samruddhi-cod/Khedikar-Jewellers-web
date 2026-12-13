/**
 * End-to-end tests for 2-step admin login (password + emailed code).
 * Needs the app running and a database it can reach (uses ADMIN_EMAIL / ADMIN_PASSWORD / AUTH_SECRET from .env):
 *   BASE_URL=http://localhost:3000 npx tsx --test tests/admin-otp.e2e.test.ts
 * The real code is only ever stored hashed, so the test plants a known code in the challenge row.
 */
import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { SignJWT } from "jose";
import { PrismaClient } from "@prisma/client";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const EMAIL = (process.env.ADMIN_EMAIL ?? "").toLowerCase();
const PASSWORD = process.env.ADMIN_PASSWORD ?? "";
const db = new PrismaClient();
const startedAt = new Date();

class Browser {
  jar = new Map<string, string>();
  async req(path: string, method = "GET", body?: unknown) {
    const res = await fetch(BASE + path, {
      method, redirect: "manual",
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), Origin: BASE, cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ") },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie()) {
      const [kv] = c.split(";"); const i = kv.indexOf("=");
      const name = kv.slice(0, i), val = kv.slice(i + 1);
      if (/Max-Age=0|expires=Thu, 01 Jan 1970/i.test(c) || val === "") this.jar.delete(name); else this.jar.set(name, val);
    }
    const text = await res.text();
    let json: any = null; try { json = JSON.parse(text); } catch { /* html */ }
    return { status: res.status, json, text, location: res.headers.get("location") ?? "" };
  }
}

/** Same derivation as src/lib/server/admin-otp.ts (OTP_SECRET, else derived from AUTH_SECRET). */
function hashCode(id: string, code: string) {
  const own = process.env.OTP_SECRET;
  const key = own && own.length >= 32 ? Buffer.from(own) : crypto.createHmac("sha256", process.env.AUTH_SECRET!).update("khedikar/admin-otp/v1").digest();
  return crypto.createHmac("sha256", key).update(`${id}:${code}`).digest("hex");
}
const adminId = async () => (await db.admin.findUniqueOrThrow({ where: { email: EMAIL } })).id;
const latest = async () => db.adminLoginChallenge.findFirstOrThrow({ where: { adminId: await adminId() }, orderBy: { createdAt: "desc" } });
/** Replace the (unknown) emailed code with a known one, as if we had read the email. */
async function plant(code: string) {
  const ch = await latest();
  await db.adminLoginChallenge.update({ where: { id: ch.id }, data: { codeHash: hashCode(ch.id, code) } });
  return ch.id;
}
const login = (b: Browser) => b.req("/api/admin/auth/login", "POST", { email: EMAIL, password: PASSWORD });

test.before(() => assert.ok(EMAIL && PASSWORD && process.env.AUTH_SECRET, "ADMIN_EMAIL / ADMIN_PASSWORD / AUTH_SECRET must be set"));
test.after(async () => {
  // Leave no test challenges behind (they count towards the per-admin login limit).
  await db.adminLoginChallenge.deleteMany({ where: { createdAt: { gte: startedAt } } });
  await db.$disconnect();
});

test("wrong password: no code, no pending sign-in", async () => {
  const b = new Browser();
  const r = await b.req("/api/admin/auth/login", "POST", { email: EMAIL, password: "definitely-wrong-pw" });
  assert.equal(r.status, 401);
  assert.equal(b.jar.has("kj_admin_otp"), false);
  assert.equal(b.jar.has("kj_admin"), false);
  assert.equal((await b.req("/admin/login/verify")).location.endsWith("/admin/login"), true, "code page needs a pending sign-in");
});

test("correct password + correct code; wrong codes before; replay after", async () => {
  const b = new Browser();
  const r = await login(b);
  assert.equal(r.status, 200);
  assert.equal(r.json.otpRequired, true);
  assert.match(r.json.maskedEmail, /•/);
  assert.ok(!JSON.stringify(r.json).match(/\b\d{6}\b/), "response never contains a code");
  assert.ok(b.jar.has("kj_admin_otp"), "pending cookie set");
  assert.equal(b.jar.has("kj_admin"), false, "NO admin session before the code");

  // Password alone must not open anything.
  assert.match((await b.req("/admin")).location, /\/admin\/login$/);
  assert.equal((await b.req("/api/admin/settings", "PUT", {})).status, 401);
  const page = await b.req("/admin/login/verify");
  assert.equal(page.status, 200);
  assert.match(page.text, /Check your email/);

  const ch = await latest();
  assert.equal(ch.codeHash.length, 64, "only a hash is stored");
  assert.ok(ch.expiresAt.getTime() - ch.createdAt.getTime() <= 5 * 60_000 + 1000, "valid 5 minutes");

  await plant("123456");
  assert.equal((await b.req("/api/admin/auth/otp/verify", "POST", { code: "12345" })).status, 400, "must be 6 digits");
  const w1 = await b.req("/api/admin/auth/otp/verify", "POST", { code: "000001" });
  assert.equal(w1.status, 400); assert.match(w1.json.error, /4 tries left/);
  const w2 = await b.req("/api/admin/auth/otp/verify", "POST", { code: "000002" });
  assert.match(w2.json.error, /3 tries left/);

  const stolenPending = b.jar.get("kj_admin_otp")!;
  const okv = await b.req("/api/admin/auth/otp/verify", "POST", { code: "123456" });
  assert.equal(okv.status, 200);
  assert.ok(b.jar.has("kj_admin"), "admin session issued after the code");
  assert.equal(b.jar.has("kj_admin_otp"), false, "pending cookie cleared");
  assert.equal((await b.req("/admin")).status, 200, "dashboard opens");
  assert.ok((await latest()).consumedAt, "challenge marked used");

  // Replay: same code with the old pending cookie.
  const attacker = new Browser(); attacker.jar.set("kj_admin_otp", stolenPending);
  const replay = await attacker.req("/api/admin/auth/otp/verify", "POST", { code: "123456" });
  assert.equal(replay.status, 401);
  assert.equal(attacker.jar.has("kj_admin"), false);

  // Logout ends the session.
  assert.equal((await b.req("/api/admin/auth/logout", "POST")).status, 200);
  assert.match((await b.req("/admin")).location, /\/admin\/login$/);
});

test("expired code, resend cooldown, resend replaces the old code", async () => {
  const b = new Browser();
  assert.equal((await login(b)).status, 200);
  const id = await plant("111111");

  // Resend straight away is refused (60 s cooldown).
  const early = await b.req("/api/admin/auth/otp/resend", "POST");
  assert.equal(early.status, 429); assert.ok(early.json.retryAfter > 0);

  // Expire it.
  await db.adminLoginChallenge.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  const exp = await b.req("/api/admin/auth/otp/verify", "POST", { code: "111111" });
  assert.equal(exp.status, 410); assert.match(exp.json.error, /expired/);

  // Page refresh during verification still works.
  assert.equal((await b.req("/admin/login/verify")).status, 200);

  // After the cooldown a new code is sent; the old one stops working.
  await db.adminLoginChallenge.update({ where: { id }, data: { lastSentAt: new Date(Date.now() - 61_000) } });
  const rs = await b.req("/api/admin/auth/otp/resend", "POST");
  assert.equal(rs.status, 200); assert.equal(rs.json.resendIn, 60);
  const after = await db.adminLoginChallenge.findUniqueOrThrow({ where: { id } });
  assert.equal(after.sendCount, 2); assert.equal(after.attempts, 0);
  assert.equal((await b.req("/api/admin/auth/otp/verify", "POST", { code: "111111" })).status, 400, "old code invalid");
  await plant("222222");
  assert.equal((await b.req("/api/admin/auth/otp/verify", "POST", { code: "222222" })).status, 200);
  await b.req("/api/admin/auth/logout", "POST");
});

test("5 wrong codes lock the challenge; a new login invalidates the previous code", async () => {
  const b = new Browser();
  assert.equal((await login(b)).status, 200);
  const first = await plant("333333");

  // Logging in again (e.g. second tab) closes the first challenge.
  const b2 = new Browser();
  assert.equal((await login(b2)).status, 200);
  assert.ok((await db.adminLoginChallenge.findUniqueOrThrow({ where: { id: first } })).invalidatedAt, "previous code invalidated");
  assert.equal((await b.req("/api/admin/auth/otp/verify", "POST", { code: "333333" })).status, 401);

  await plant("444444");
  for (let i = 1; i <= 4; i++) assert.equal((await b2.req("/api/admin/auth/otp/verify", "POST", { code: "99999" + i })).status, 400);
  const fifth = await b2.req("/api/admin/auth/otp/verify", "POST", { code: "999995" });
  assert.equal(fifth.status, 401); assert.match(fifth.json.error, /Too many incorrect/);
  const late = await b2.req("/api/admin/auth/otp/verify", "POST", { code: "444444" });
  assert.equal(late.status, 401, "correct code no longer accepted after lockout");
  assert.equal(b2.jar.has("kj_admin"), false);
});

test("bypass attempts: old-style admin token, forged pending cookie, direct URLs", async () => {
  const key = new TextEncoder().encode(process.env.AUTH_SECRET!);
  const id = await adminId();
  // A session token without the OTP mark (what the site issued before 2-step login) is rejected.
  const legacy = await new SignJWT({ kind: "admin" }).setProtectedHeader({ alg: "HS256" }).setSubject(id).setIssuedAt().setExpirationTime("1h").sign(key);
  const b = new Browser(); b.jar.set("kj_admin", legacy);
  assert.match((await b.req("/admin")).location, /\/admin\/login$/);
  assert.equal((await b.req("/api/admin/settings", "PUT", {})).status, 401);

  // A pending cookie for a challenge that doesn't exist does nothing.
  const fake = await new SignJWT({ kind: "admin-otp", cid: "nope" }).setProtectedHeader({ alg: "HS256" }).setSubject(id).setIssuedAt().setExpirationTime("10m").sign(key);
  const c = new Browser(); c.jar.set("kj_admin_otp", fake);
  assert.equal((await c.req("/api/admin/auth/otp/verify", "POST", { code: "123456" })).status, 401);
  assert.match((await c.req("/admin/login/verify")).location, /\/admin\/login$/);

  for (const p of ["/admin", "/admin/rates", "/admin/products", "/admin/settings"]) {
    assert.match((await new Browser().req(p)).location, /\/admin\/login$/, p);
  }
});

test("customer login is unchanged (no code step)", async () => {
  const b = new Browser();
  const email = `otp-check-${Date.now().toString(36)}@example.com`;
  const reg = await b.req("/api/auth/register", "POST", { name: "OTP Check", email, phone: "9876543210", password: "Customer-pass-123" });
  assert.equal(reg.status, 201);
  assert.ok(b.jar.has("kj_session"));
  assert.equal((await b.req("/account")).status, 200);
  await db.user.deleteMany({ where: { email } });
});
