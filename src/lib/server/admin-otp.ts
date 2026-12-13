import "server-only";
import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "./db";
import { sendEmail } from "./email";
import { otpEmail } from "./otp-email";
import { siteUrl } from "./settings";

/**
 * Admin login, step 2: a 6-digit code emailed after the password is accepted.
 *
 * - Codes come from crypto.randomInt (CSPRNG). Only HMAC-SHA256(key, challengeId:code) is stored.
 * - A challenge is valid for 5 minutes, allows 5 wrong tries, and can be used exactly once.
 * - Issuing or resending a code replaces the previous one; older challenges for the admin are closed.
 * - The challenge is bound to the admin AND to this browser through a short-lived signed
 *   "pending" cookie. The real admin session cookie is only set after the code checks out.
 * - All limits live in the database, so they hold on serverless / multi-instance hosting.
 */

export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60_000;
export const OTP_MAX_SENDS = 5; // first send + 4 resends per password login
export const OTP_MAX_LOGINS_PER_WINDOW = 5; // password-accepted logins per admin…
export const OTP_LOGIN_WINDOW_MS = 15 * 60_000; // …in this window

export const PENDING_COOKIE = "kj_admin_otp";
const PENDING_TTL_S = 15 * 60;

function authSecret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  return s;
}

/** Key for hashing codes. OTP_SECRET if set; otherwise derived from AUTH_SECRET (different key, same root). */
function otpKey(): Buffer {
  const own = process.env.OTP_SECRET;
  if (own && own.length >= 32) return Buffer.from(own);
  return crypto.createHmac("sha256", authSecret()).update("khedikar/admin-otp/v1").digest();
}

export function hashCode(challengeId: string, code: string): string {
  return crypto.createHmac("sha256", otpKey()).update(`${challengeId}:${code}`).digest("hex");
}

function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex"), y = Buffer.from(b, "hex");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

const newCode = () => crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");

export function maskEmail(email: string): string {
  const [user, domain = ""] = email.split("@");
  const shown = user.length <= 2 ? user[0] ?? "" : user.slice(0, 2);
  const [host, ...tld] = domain.split(".");
  const hostMasked = host ? host[0] + "•".repeat(Math.max(1, Math.min(host.length - 1, 6))) : "";
  return `${shown}${"•".repeat(Math.max(1, Math.min(user.length - shown.length, 6)))}@${[hostMasked, ...tld].join(".")}`;
}

/* ---------------- pending cookie (temporary, pre-OTP) ---------------- */

const enc = () => new TextEncoder().encode(authSecret());

async function setPending(adminId: string, challengeId: string) {
  const token = await new SignJWT({ kind: "admin-otp", cid: challengeId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${PENDING_TTL_S}s`)
    .sign(enc());
  (await cookies()).set(PENDING_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PENDING_TTL_S,
  });
}

export async function clearPending() {
  (await cookies()).delete(PENDING_COOKIE);
}

/** The challenge this browser is in the middle of, or null. Never trusts the cookie alone: re-reads the row. */
export async function readPending() {
  const token = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!token) return null;
  let adminId: string, challengeId: string;
  try {
    const { payload } = await jwtVerify(token, enc(), { algorithms: ["HS256"] });
    if (payload.kind !== "admin-otp" || typeof payload.sub !== "string" || typeof payload.cid !== "string") return null;
    adminId = payload.sub;
    challengeId = payload.cid;
  } catch {
    return null;
  }
  const ch = await db.adminLoginChallenge.findUnique({ where: { id: challengeId }, include: { admin: true } });
  if (!ch || ch.adminId !== adminId || !ch.admin.isActive) return null;
  return ch;
}

/* ---------------- issue / resend ---------------- */

export class OtpError extends Error {
  constructor(public status: number, message: string, public retryAfter?: number) {
    super(message);
  }
}

async function deliver(to: string, code: string) {
  const { subject, html, text } = otpEmail({ code, minutes: OTP_TTL_MS / 60_000, logoUrl: `${siteUrl()}/logo.png`, siteUrl: siteUrl() });
  await sendEmail({ to, subject, html, text });
}

/** Called after the password is verified. Creates a fresh challenge, emails the code, sets the pending cookie. */
export async function startChallenge(admin: { id: string; email: string }) {
  const since = new Date(Date.now() - OTP_LOGIN_WINDOW_MS);
  const recent = await db.adminLoginChallenge.count({ where: { adminId: admin.id, createdAt: { gte: since } } });
  if (recent >= OTP_MAX_LOGINS_PER_WINDOW) {
    throw new OtpError(429, "Too many sign-in attempts. Please wait 15 minutes and try again.");
  }

  const now = new Date();
  // Only one live code per admin: close anything still open.
  await db.adminLoginChallenge.updateMany({
    where: { adminId: admin.id, consumedAt: null, invalidatedAt: null },
    data: { invalidatedAt: now },
  });

  const code = newCode();
  const id = crypto.randomUUID();
  await db.adminLoginChallenge.create({
    data: { id, adminId: admin.id, codeHash: hashCode(id, code), expiresAt: new Date(now.getTime() + OTP_TTL_MS), lastSentAt: now },
  });
  try {
    await deliver(admin.email, code);
  } catch (e) {
    await db.adminLoginChallenge.update({ where: { id }, data: { invalidatedAt: new Date() } });
    throw e;
  }
  await setPending(admin.id, id);
  return { challengeId: id };
}

/** New code for the challenge this browser is on (same login), after the cooldown. Replaces the old code. */
export async function resendChallenge() {
  const ch = await readPending();
  if (!ch || ch.consumedAt || ch.invalidatedAt) throw new OtpError(401, "Your sign-in session has ended. Please log in again.");
  const waitMs = ch.lastSentAt.getTime() + OTP_RESEND_COOLDOWN_MS - Date.now();
  if (waitMs > 0) throw new OtpError(429, `Please wait ${Math.ceil(waitMs / 1000)}s before requesting a new code.`, Math.ceil(waitMs / 1000));
  if (ch.sendCount >= OTP_MAX_SENDS) throw new OtpError(429, "Too many codes requested. Please log in again.");

  const code = newCode();
  const now = new Date();
  // Conditional update: two parallel resends can't both win, and a used/closed challenge can't be revived.
  const upd = await db.adminLoginChallenge.updateMany({
    where: { id: ch.id, consumedAt: null, invalidatedAt: null, lastSentAt: ch.lastSentAt },
    data: { codeHash: hashCode(ch.id, code), expiresAt: new Date(now.getTime() + OTP_TTL_MS), attempts: 0, lastSentAt: now, sendCount: { increment: 1 } },
  });
  if (upd.count !== 1) throw new OtpError(409, "A new code was just requested. Please check your email.");
  try {
    await deliver(ch.admin.email, code);
  } catch (e) {
    await db.adminLoginChallenge.update({ where: { id: ch.id }, data: { invalidatedAt: new Date() } });
    await clearPending();
    throw e;
  }
  return { resendIn: OTP_RESEND_COOLDOWN_MS / 1000 };
}

/* ---------------- verify ---------------- */

/** Returns the admin id when the code is right. Throws OtpError otherwise. Does not create the session. */
export async function verifyChallenge(code: string): Promise<string> {
  const ch = await readPending();
  if (!ch || ch.consumedAt || ch.invalidatedAt) throw new OtpError(401, "Your sign-in session has ended. Please log in again.");
  if (ch.expiresAt.getTime() <= Date.now()) throw new OtpError(410, "This code has expired. Request a new code.");

  // Count the attempt first (atomically), so parallel guesses can't exceed the limit.
  const counted = await db.adminLoginChallenge.updateMany({
    where: { id: ch.id, consumedAt: null, invalidatedAt: null, attempts: { lt: OTP_MAX_ATTEMPTS }, expiresAt: { gt: new Date() } },
    data: { attempts: { increment: 1 } },
  });
  if (counted.count !== 1) {
    const fresh = await db.adminLoginChallenge.findUnique({ where: { id: ch.id } });
    if (fresh && fresh.expiresAt.getTime() <= Date.now() && !fresh.invalidatedAt && !fresh.consumedAt) throw new OtpError(410, "This code has expired. Request a new code.");
    await clearPending();
    throw new OtpError(401, "Too many incorrect codes. Please log in again.");
  }
  const row = await db.adminLoginChallenge.findUnique({ where: { id: ch.id } });
  if (!row) throw new OtpError(401, "Your sign-in session has ended. Please log in again.");

  if (!sameHash(hashCode(ch.id, code), row.codeHash)) {
    const left = OTP_MAX_ATTEMPTS - row.attempts;
    if (left <= 0) {
      await db.adminLoginChallenge.update({ where: { id: ch.id }, data: { invalidatedAt: new Date() } });
      await clearPending();
      throw new OtpError(401, "Too many incorrect codes. Please log in again.");
    }
    throw new OtpError(400, `Incorrect code. ${left} ${left === 1 ? "try" : "tries"} left.`);
  }

  // Use it exactly once (a replay or a parallel request loses this race).
  const used = await db.adminLoginChallenge.updateMany({
    where: { id: ch.id, consumedAt: null, invalidatedAt: null },
    data: { consumedAt: new Date() },
  });
  if (used.count !== 1) throw new OtpError(401, "This code has already been used. Please log in again.");
  await clearPending();
  return ch.adminId;
}
