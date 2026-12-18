// Local development PostgreSQL server (real PostgreSQL binaries, no Docker needed).
// Usage: npm run db:local:start  (keeps running until Ctrl+C)
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";
import fs from "node:fs";

const port = Number(process.env.LOCAL_PG_PORT || 55432);
const databaseDir = path.resolve(process.cwd(), ".local-db");
const fresh = !fs.existsSync(path.join(databaseDir, "PG_VERSION"));

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  onLog: (message) => console.log("[pg]", message),
  onError: (error) => console.error("[pg:error]", error instanceof Error ? error.message : error),
});

try {
  if (fresh) {
    console.log("[pg] initialising local cluster in", databaseDir);
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase("royal_cafe");
    console.log("[pg] created database royal_cafe");
  } catch (error) {
    console.log("[pg] database royal_cafe already exists");
  }
  console.log(`PG_LOCAL_READY postgresql://postgres:postgres@127.0.0.1:${port}/royal_cafe`);
} catch (error) {
  console.error("[pg] failed to start:", error);
  process.exit(1);
}

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  try {
    await pg.stop();
  } catch {
    // ignore
  }
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Keep the manager process alive so the database stays available.
setInterval(() => {}, 60_000);
