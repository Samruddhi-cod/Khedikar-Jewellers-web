/**
 * Starts a real PostgreSQL server for local development (no Docker / installer needed).
 * Data lives in ./.pgdata. Leave this running in its own terminal: `npm run db:local`.
 * Matches DATABASE_URL in .env.example.
 */
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";

async function main() {
  const dataDir = "./.pgdata";
  const fresh = !fs.existsSync(dataDir + "/PG_VERSION");
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir, user: "khedikar", password: "khedikar", port: Number(process.env.PGPORT ?? 5433), persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });
  if (fresh) await pg.initialise();
  await pg.start();
  try { await pg.createDatabase("khedikar"); } catch { /* already exists */ }
  console.log("PostgreSQL ready on postgresql://khedikar:khedikar@localhost:5433/khedikar  (Ctrl+C to stop)");
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on("SIGINT", stop); process.on("SIGTERM", stop);
  setInterval(() => {}, 1 << 30);
}
main().catch((e) => { console.error(e); process.exit(1); });
