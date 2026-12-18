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

const databaseUrl = process.env.DATABASE_URL || `postgresql://postgres:postgres@127.0.0.1:${pgPort}/${dbName}?schema=public`;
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
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", String(port)], {
  stdio: "inherit",
  env,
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
