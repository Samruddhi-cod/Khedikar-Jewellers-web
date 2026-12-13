import "server-only";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "./db";

export const CUSTOMER_COOKIE = "kj_session";
export const ADMIN_COOKIE = "kj_admin";

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  return new TextEncoder().encode(s);
}

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);
/** Compared against when the account doesn't exist, so response time doesn't reveal which emails are registered. */
let dummy: Promise<string> | null = null;
export const dummyHash = () => (dummy ??= bcrypt.hash("not-a-real-password", 12));

type Kind = "customer" | "admin";
const TTL: Record<Kind, number> = { customer: 60 * 60 * 24 * 14, admin: 60 * 60 * 12 };
const COOKIE: Record<Kind, string> = { customer: CUSTOMER_COOKIE, admin: ADMIN_COOKIE };

/** Marks an admin session as issued only after password + emailed code. Required everywhere admin access is checked. */
export const ADMIN_AMR = "pwd+otp";

/** Customer sessions: after password login. Admin sessions: ONLY from the OTP verify route (see admin-otp.ts). */
export async function createSession(kind: Kind, id: string) {
  const token = await new SignJWT(kind === "admin" ? { kind, amr: ADMIN_AMR } : { kind })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${TTL[kind]}s`)
    .sign(secret());
  (await cookies()).set(COOKIE[kind], token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TTL[kind],
  });
}

export async function destroySession(kind: Kind) {
  (await cookies()).delete(COOKIE[kind]);
}

async function readSubject(kind: Kind): Promise<string | null> {
  const token = (await cookies()).get(COOKIE[kind])?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (payload.kind !== kind || typeof payload.sub !== "string") return null;
    // Admin tokens without the OTP mark (e.g. issued before 2-step login existed) are rejected.
    if (kind === "admin" && payload.amr !== ADMIN_AMR) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export type SessionUser = { id: string; name: string; email: string; phone: string | null };

/** Current customer, re-checked against the database on every call (deactivated accounts are locked out immediately). */
export async function getCustomer(): Promise<SessionUser | null> {
  const id = await readSubject("customer");
  if (!id) return null;
  const u = await db.user.findUnique({ where: { id } });
  if (!u || !u.isActive) return null;
  return { id: u.id, name: u.name, email: u.email, phone: u.phone };
}

export type SessionAdmin = { id: string; name: string; email: string };

export async function getAdmin(): Promise<SessionAdmin | null> {
  const id = await readSubject("admin");
  if (!id) return null;
  const a = await db.admin.findUnique({ where: { id } });
  if (!a || !a.isActive) return null;
  return { id: a.id, name: a.name, email: a.email };
}
