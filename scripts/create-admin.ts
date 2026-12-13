/** Usage: npm run admin:create -- you@example.com "StrongPassword1" "Owner Name"  (or set ADMIN_EMAIL / ADMIN_PASSWORD) */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const [, , a, b, c] = process.argv;
const email = (a ?? process.env.ADMIN_EMAIL ?? "").toLowerCase();
const password = b ?? process.env.ADMIN_PASSWORD ?? "";
const name = c ?? process.env.ADMIN_NAME ?? "Shop Owner";

async function main() {
  if (!email || password.length < 10) throw new Error("Provide an email and a password of at least 10 characters.");
  const passwordHash = await bcrypt.hash(password, 12);
  await db.admin.upsert({ where: { email }, create: { email, name, passwordHash }, update: { passwordHash, name, isActive: true } });
  console.log(`Admin ready: ${email}`);
}
main().catch((e) => { console.error(e.message); process.exit(1); }).finally(() => db.$disconnect());
