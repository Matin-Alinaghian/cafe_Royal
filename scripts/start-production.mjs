// Production entrypoint for hosts without a managed database.
// Starts an embedded PostgreSQL inside the app container (data lives in the container),
// runs Prisma migrations + seed, then starts the Next.js server on PORT.
import EmbeddedPostgres from "embedded-postgres";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PORT || 8080);
const pgPort = Number(process.env.PG_PORT || 55432);
const databaseDir = process.env.PG_DATA_DIR || "/tmp/royal-cafe-pg";
const dbName = "royal_cafe";
const fresh = !fs.existsSync(path.join(databaseDir, "PG_VERSION"));

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port: pgPort,
  persistent: true,
  autoRehydrateSymlinks: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  // The free host gives the whole container 512 MB. Keep Postgres lean
  // (default shared_buffers alone would take 128 MB) so the app has room.
  postgresFlags: [
    "-c", "shared_buffers=16MB",
    "-c", "work_mem=1MB",
    "-c", "maintenance_work_mem=16MB",
    "-c", "effective_cache_size=64MB",
    "-c", "max_connections=10",
    "-c", "wal_buffers=1MB",
    "-c", "min_wal_size=32MB",
    "-c", "max_wal_size=96MB",
    "-c", "jit=off",
    "-c", "autovacuum=off",
    "-c", "max_worker_processes=2",
    "-c", "max_parallel_workers=0",
    "-c", "synchronous_commit=off",
    "-c", "fsync=off",
    "-c", "full_page_writes=off",
  ],
  onLog: (message) => console.log("[pg]", message),
  onError: (error) => console.error("[pg:error]", error instanceof Error ? error.message : error),
});

console.log(`[start] starting embedded PostgreSQL (${fresh ? "new cluster" : "existing cluster"}) on port ${pgPort}`);
if (fresh) await pg.initialise();
await pg.start();
try {
  await pg.createDatabase(dbName);
} catch {
  // database already exists
}

function withPoolLimits(url) {
  // A small Prisma pool keeps Postgres backend memory low.
  try {
    const parsed = new URL(url);
    if (!parsed.searchParams.has("connection_limit")) parsed.searchParams.set("connection_limit", "5");
    if (!parsed.searchParams.has("pool_timeout")) parsed.searchParams.set("pool_timeout", "20");
    return parsed.toString();
  } catch {
    return url;
  }
}

const databaseUrl = withPoolLimits(process.env.DATABASE_URL || `postgresql://postgres:postgres@127.0.0.1:${pgPort}/${dbName}?schema=public`);
const env = {
  ...process.env,
  DATABASE_URL: databaseUrl,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@royalcoffee.ir",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "admin123",
};

function run(label, args) {
  console.log(`[start] ${label}`);
  const result = spawnSync(process.execPath, args, { stdio: "inherit", env });
  if (result.status !== 0) {
    console.error(`[start] ${label} failed with exit code ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

run("prisma migrate deploy", ["node_modules/prisma/build/index.js", "migrate", "deploy"]);
run("prisma db seed", ["node_modules/tsx/dist/cli.mjs", "prisma/seed.ts"]);

console.log(`[start] starting Next.js on 0.0.0.0:${port}`);
// Cap the Next.js heap so the server triggers garbage collection early instead
// of growing past the host memory limit (which restarts the app).
const nextEnv = {
  ...env,
  NODE_OPTIONS: [process.env.NODE_OPTIONS, "--max-old-space-size=208"].filter(Boolean).join(" "),
};
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", String(port)], {
  stdio: "inherit",
  env: nextEnv,
});

server.on("exit", (code) => {
  console.error(`[start] Next.js exited with code ${code}`);
  process.exit(code ?? 1);
});

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  try {
    server.kill("SIGTERM");
  } catch {
    // ignore
  }
  try {
    await pg.stop();
  } catch {
    // ignore
  }
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
