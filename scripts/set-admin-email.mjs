// Changes the email address of an existing admin (the inbox that receives sign-in codes).
// The password and everything else stay the same. Nothing else in the database is touched.
//
// Live site:  node scripts/with-live-env.cjs node scripts/set-admin-email.mjs new@example.com
//   - uses DATABASE_URL and the current ADMIN_EMAIL from .env.live.local
//   - afterwards updates ADMIN_EMAIL in .env.live.local to match
import fs from "node:fs";
import { PrismaClient } from "@prisma/client";

const LIVE_FILE = ".env.live.local";
const next = (process.argv[2] ?? "").trim().toLowerCase();
const current = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)) { console.error("Usage: ... set-admin-email.mjs new@example.com"); process.exit(1); }
if (!current) { console.error("ADMIN_EMAIL (the current admin email) is not set."); process.exit(1); }
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set."); process.exit(1); }

const mask = (e) => { const [u, d] = e.split("@"); return `${u[0]}•••@${d}`; };
const host = (() => { try { return new URL(process.env.DATABASE_URL).host; } catch { return "?"; } })();

const db = new PrismaClient();
try {
  if (current === next) { console.log(`Admin email is already ${mask(next)} — nothing to do.`); process.exit(0); }
  const admin = await db.admin.findUnique({ where: { email: current } });
  if (!admin) { console.error(`No admin with the current email (${mask(current)}) on ${host}. Nothing changed.`); process.exit(1); }
  if (await db.admin.findUnique({ where: { email: next } })) { console.error(`An admin with ${mask(next)} already exists on ${host}. Nothing changed.`); process.exit(1); }
  await db.admin.update({ where: { id: admin.id }, data: { email: next } });
  console.log(`✓ Admin email changed ${mask(current)} → ${mask(next)} on ${host}`);
  if (fs.existsSync(LIVE_FILE) && process.env.KJ_LIVE_ENV === "1") {
    const text = fs.readFileSync(LIVE_FILE, "utf8");
    const line = `ADMIN_EMAIL="${next}"`;
    fs.writeFileSync(LIVE_FILE, /^ADMIN_EMAIL=.*$/m.test(text) ? text.replace(/^ADMIN_EMAIL=.*$/m, line) : `${text.trimEnd()}\n${line}\n`);
    console.log(`✓ ${LIVE_FILE} updated`);
  }
} finally {
  await db.$disconnect();
}
