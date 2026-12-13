// Asks for the live database link and admin login, and saves them to .env.production.local
// (git-ignored, stays on this computer). Run: node scripts/set-live-env.mjs
import fs from "node:fs";
import readline from "node:readline";

const FILE = ".env.production.local";

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      // Print the question, then echo nothing while the user types.
      rl._writeToOutput = (s) => { if (s.includes(question)) rl.output.write(s); };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim().replace(/^"(.*)"$/, "$1"));
    });
  });
}

const q = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

console.log("\nLive settings for Khedikar Jewellers (saved only on this computer).\n");

let url = "";
while (!/^postgres(ql)?:\/\/\S+@\S+/.test(url)) {
  url = await ask("1) Paste the Neon connection string (starts with postgresql://): ", true);
  if (!/^postgres(ql)?:\/\/\S+@\S+/.test(url)) console.log("   That doesn't look like a postgresql:// link. Copy it again from Neon -> Connect.");
}
if (!/sslmode=/.test(url)) url += (url.includes("?") ? "&" : "?") + "sslmode=require";

let email = "";
while (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  email = await ask("2) Live admin email: ");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) console.log("   Please enter a valid email.");
}

let pw = "";
for (;;) {
  pw = await ask("3) Live admin password (hidden, 12+ characters): ", true);
  if (pw.length < 12) { console.log("   Too short - use at least 12 characters."); continue; }
  const again = await ask("   Type the password again (hidden): ", true);
  if (again !== pw) { console.log("   The two passwords don't match. Try again."); continue; }
  break;
}

fs.writeFileSync(
  FILE,
  [
    "# LIVE settings - used from this computer to set up the live database.",
    "# Private: git-ignored, never uploaded.",
    `DATABASE_URL=${q(url)}`,
    `ADMIN_EMAIL=${q(email)}`,
    `ADMIN_PASSWORD=${q(pw)}`,
    `ADMIN_NAME="Rupesh Khedikar"`,
    "",
  ].join("\n"),
);
console.log(`\nSaved to ${FILE}. Go back to Claude and say "saved".\n`);
