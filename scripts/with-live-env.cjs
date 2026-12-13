// Runs a command with the LIVE settings from .env.live.local (overriding .env).
// Usage: node scripts/with-live-env.cjs <command...>
const { spawnSync } = require("node:child_process");
require("dotenv").config({ path: ".env.live.local", override: true, quiet: true });
process.env.KJ_LIVE_ENV = "1";
if (!process.env.DATABASE_URL || !/neon\.tech|^postgres/.test(process.env.DATABASE_URL)) {
  console.error(".env.live.local has no DATABASE_URL"); process.exit(1);
}
const r = spawnSync(process.argv.slice(2).join(" "), { stdio: "inherit", shell: true, env: process.env });
process.exit(r.status ?? 1);
