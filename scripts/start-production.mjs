// Production entrypoint for hosts without a managed database.
// Starts an embedded PostgreSQL inside the app container (data lives in the container),
// runs Prisma migrations + seed, then serves the Next.js app on PORT.
// Next.js runs inside this same Node process to keep the memory footprint small.
import EmbeddedPostgres from "embedded-postgres";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const port = Number(process.env.PORT || 8080);
const pgPort = Number(process.env.PG_PORT || 55432);
const databaseDir = process.env.PG_DATA_DIR || "/tmp/royal-cafe-pg";
const dbName = "royal_cafe";
const fresh = !fs.existsSync(path.join(databaseDir, "PG_VERSION"));

fs.mkdirSync(databaseDir, { recursive: true });

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port: pgPort,
  persistent: true,
  autoRehydrateSymlinks: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  // Small footprint: the free host gives this app only 128 MB of RAM.
  postgresFlags: [
    "-c", "shared_buffers=16MB",
    "-c", "work_mem=1MB",
    "-c", "maintenance_work_mem=8MB",
    "-c", "effective_cache_size=32MB",
    "-c", "max_connections=20",
    "-c", "wal_buffers=1MB",
    "-c", "min_wal_size=32MB",
    "-c", "max_wal_size=64MB",
    "-c", "jit=off",
    "-c", "autovacuum=off",
    "-c", "synchronous_commit=off",
    "-c", "full_page_writes=off",
    "-c", "fsync=off",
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

const databaseUrl = process.env.DATABASE_URL || `postgresql://postgres:postgres@127.0.0.1:${pgPort}/${dbName}?schema=public`;

// AUTH_SECRET is required for admin/customer login cookies. If the host does not
// provide one, create it once next to the database data so it stays stable.
function resolveAuthSecret() {
  const fromEnv = process.env.AUTH_SECRET;
  if (fromEnv && fromEnv.length >= 24) return fromEnv;
  const secretFile = path.join(databaseDir, ".auth-secret");
  try {
    const saved = fs.readFileSync(secretFile, "utf8").trim();
    if (saved.length >= 24) return saved;
  } catch {
    // not created yet
  }
  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  console.log("[start] AUTH_SECRET not set; generated a local secret");
  return generated;
}

const authSecret = resolveAuthSecret();
const env = {
  ...process.env,
  NODE_ENV: "production",
  DATABASE_URL: databaseUrl,
  AUTH_SECRET: authSecret,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@royalcoffee.ir",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || "admin123",
};
Object.assign(process.env, env);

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
const { default: next } = await import("next");
const app = next({ dev: false, hostname: "0.0.0.0", port });
await app.prepare();
const handle = app.getRequestHandler();
const server = createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error("[start] request failed", error);
    if (!res.headersSent) res.statusCode = 500;
    res.end("Internal Server Error");
  });
});
server.listen(port, "0.0.0.0", () => {
  console.log(`[start] ready on http://0.0.0.0:${port}`);
});

let stopping = false;
async function shutdown() {
  if (stopping) return;
  stopping = true;
  try {
    server.close();
  } catch {
    // ignore
  }
  try {
    await app.close();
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
