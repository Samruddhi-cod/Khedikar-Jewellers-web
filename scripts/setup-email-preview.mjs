// One-time setup for admin sign-in codes. Run in a terminal:  node scripts/setup-email-preview.mjs
// Typing of secrets is hidden and nothing secret is printed or saved in the project.
//
// It will:
//   1. ask for the Neon PREVIEW branch connection string and the Resend API key
//   2. send one test email through Resend (checks the key and the verified domain)
//   3. add the new login-code table to the PREVIEW database branch (not the live one)
//   4. set the admin email on the PREVIEW branch to the inbox you choose
//   5. save settings in Vercel:
//        Preview (git branch admin-email-otp): DATABASE_URL, AUTH_SECRET (new random), RESEND_API_KEY, EMAIL_FROM, NEXT_PUBLIC_SITE_URL
//        Production: RESEND_API_KEY, EMAIL_FROM  (used only after the next live deploy)
import fs from "node:fs";
import crypto from "node:crypto";
import readline from "node:readline";
import { spawnSync } from "node:child_process";

const BRANCH = "admin-email-otp";
const SITE = "https://khedikarjewellers.com";

function readEnvFile(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
    out[m[1]] = v;
  }
  return out;
}
function ask(question, { hidden = false, fallback = "" } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); };
    rl.question(question, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); resolve(a.trim().replace(/^"(.*)"$/, "$1") || fallback); });
  });
}
const host = (url) => { try { return new URL(url).host; } catch { return ""; } };
const fail = (msg) => { console.error(`\n✗ ${msg}\n`); process.exit(1); };

function setVar(name, value, env) {
  const args = ["vercel@latest", "env", "add", name, "--environment", env, "--force", "--yes", ...(env === "preview" ? ["--git-branch", BRANCH] : []), ...(name.startsWith("NEXT_PUBLIC_") ? ["--no-sensitive"] : ["--sensitive"])];
  const r = spawnSync("npx " + args.join(" "), { shell: true, input: value, encoding: "utf8" });
  const ok = r.status === 0;
  console.log(ok ? `  ✓ ${name} (${env})` : `  ✗ ${name} (${env}) failed:\n${(r.stderr || r.stdout || "").split("\n").slice(-4).join("\n")}`);
  return ok;
}

const live = readEnvFile(".env.live.local");
if (!live.DATABASE_URL || !live.ADMIN_EMAIL) fail(".env.live.local needs DATABASE_URL and ADMIN_EMAIL (run node scripts/set-live-env.mjs).");

console.log("\nAdmin sign-in codes — preview setup. Typing of secrets is hidden.\n");
// Describe what was pasted without revealing it (length + first 3 characters only).
const hint = (v) => (v ? `got ${v.length} characters starting with "${v.slice(0, 3)}"` : "got nothing — the paste may not have worked");
async function askUntil(question, check) {
  for (let i = 0; i < 3; i++) {
    const v = (await ask(question, { hidden: true })).replace(/^psql\s+/, "").replace(/^'(.*)'$/, "$1").trim();
    const problem = check(v);
    if (!problem) { console.log(`   ✓ ${hint(v).replace(/ starting.*/, "")}`); return v; }
    console.log(`   ✗ ${problem} (${hint(v)}). Copy it again and paste with right-click, then Enter.`);
  }
  fail("Stopped after 3 tries. Nothing was changed.");
}

const previewDb = await askUntil("1) Neon PREVIEW branch connection string: ", (v) =>
  !/^postgres(ql)?:\/\/\S+@\S+/.test(v) ? "That isn't a postgresql:// connection string"
  : host(v) === host(live.DATABASE_URL) ? "That is the LIVE (production) database — pick the preview branch in Neon's Connect window"
  : null);

const resendKey = await askUntil("2) Resend API key (starts with re_): ", (v) =>
  !/^re_[A-Za-z0-9_-]{8,}$/.test(v) ? "That isn't a Resend API key" : null);

const from = await ask('3) Sender [Khedikar Jewellers <security@khedikarjewellers.com>]: ', { fallback: "Khedikar Jewellers <security@khedikarjewellers.com>" });
const adminEmail = (await ask("4) Inbox for admin sign-in codes [khedikarrupesh@gmail.com]: ", { fallback: "khedikarrupesh@gmail.com" })).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) fail("That email address doesn't look right.");

console.log("\n• Sending a test email through Resend …");
const res = await fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
  body: JSON.stringify({ from, to: [adminEmail], subject: "Khedikar Jewellers — email setup test", text: "This is a test from the admin sign-in code setup. Sign-in codes will arrive at this address. No action needed." }),
});
if (!res.ok) {
  let why = ""; try { why = (await res.json()).message ?? ""; } catch { /* ignore */ }
  fail(`Resend refused the test email (HTTP ${res.status}). ${why}\n  Check that khedikarjewellers.com shows "Verified" in Resend → Domains, and that the sender uses that domain.`);
}
console.log(`  ✓ Test email sent to ${adminEmail} — check the inbox (and Spam).`);

console.log("\n• Adding the login-code table to the PREVIEW database branch …");
const childEnv = { ...process.env, DATABASE_URL: previewDb };
delete childEnv.KJ_LIVE_ENV;
let r = spawnSync("npx prisma migrate deploy", { shell: true, stdio: "inherit", env: childEnv });
if (r.status !== 0) fail("Migration on the preview branch failed (see above). Nothing was changed in Vercel.");

console.log("\n• Setting the admin email on the PREVIEW branch …");
r = spawnSync(`node scripts/set-admin-email.mjs ${adminEmail}`, { shell: true, stdio: "inherit", env: { ...childEnv, ADMIN_EMAIL: live.ADMIN_EMAIL } });
if (r.status !== 0) fail("Could not set the admin email on the preview branch (see above).");

console.log(`\n• Saving settings in Vercel …`);
let ok = true;
ok = setVar("DATABASE_URL", previewDb, "preview") && ok;
ok = setVar("AUTH_SECRET", crypto.randomBytes(48).toString("base64url"), "preview") && ok;
ok = setVar("RESEND_API_KEY", resendKey, "preview") && ok;
ok = setVar("EMAIL_FROM", from, "preview") && ok;
ok = setVar("NEXT_PUBLIC_SITE_URL", SITE, "preview") && ok;
ok = setVar("RESEND_API_KEY", resendKey, "production") && ok;
ok = setVar("EMAIL_FROM", from, "production") && ok;

console.log(ok
  ? "\n✓ All done. Tell Claude \"preview setup done\". The live site is unchanged.\n"
  : "\n✗ Some Vercel settings failed (see above). Tell Claude what it says.\n");
