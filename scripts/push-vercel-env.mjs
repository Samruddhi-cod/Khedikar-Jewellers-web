// Sends the secret settings to the linked Vercel project (Production), without printing them.
//   DATABASE_URL      <- from .env.production.local (filled earlier with scripts/set-live-env.mjs)
//   AUTH_SECRET       <- a fresh random value made here
//   CLOUDINARY_*      <- asked for (hidden); press Enter to skip
// Run: node scripts/push-vercel-env.mjs   (after `npx vercel login` and `npx vercel link`)
import fs from "node:fs";
import crypto from "node:crypto";
import readline from "node:readline";
import { spawnSync } from "node:child_process";

function readEnvFile(file) {
  const out = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2].trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    out[m[1]] = v;
  }
  return out;
}

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); };
    rl.question(question, (a) => { rl.close(); process.stdout.write("\n"); resolve(a.trim().replace(/^"(.*)"$/, "$1")); });
  });
}

function setVar(name, value) {
  // Replace any existing value, then add the new one for Production.
  spawnSync("npx vercel@latest env rm " + name + " production --yes", { shell: true, stdio: "ignore" });
  const r = spawnSync("npx vercel@latest env add " + name + " production", { shell: true, input: value, encoding: "utf8" });
  const ok = r.status === 0 && /Added/i.test((r.stdout || "") + (r.stderr || ""));
  console.log(ok ? `  ✓ ${name}` : `  ✗ ${name} failed:\n${(r.stderr || r.stdout || "").split("\n").slice(-4).join("\n")}`);
  return ok;
}

const live = readEnvFile(".env.production.local");
const db = live.DATABASE_URL || "";
if (!/^postgres(ql)?:\/\/\S+@\S+/.test(db)) {
  console.error("No valid DATABASE_URL in .env.production.local. Run: node scripts/set-live-env.mjs");
  process.exit(1);
}

console.log("\nCloudinary keys (Cloudinary -> Dashboard). Typing is hidden. Press Enter to skip any.");
const cloudName = await ask("  Cloud name: ");
const apiKey = await ask("  API Key: ");
const apiSecret = await ask("  API Secret: ");

console.log("\nSending settings to Vercel (Production)…");
let ok = true;
ok = setVar("DATABASE_URL", db) && ok;
ok = setVar("AUTH_SECRET", crypto.randomBytes(48).toString("base64url")) && ok;
if (cloudName && apiKey && apiSecret) {
  ok = setVar("CLOUDINARY_CLOUD_NAME", cloudName) && ok;
  ok = setVar("CLOUDINARY_API_KEY", apiKey) && ok;
  ok = setVar("CLOUDINARY_API_SECRET", apiSecret) && ok;
} else {
  console.log("  – Cloudinary skipped (product photo uploads in the admin won't work until it's added)");
}
console.log(ok ? '\nDone. Go back to Claude and say "done".\n' : "\nSomething failed - tell Claude what it says above.\n");
