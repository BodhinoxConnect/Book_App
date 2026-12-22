// Runs every test against a separate local database that is emptied first.
import { execSync, spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const base = "postgresql://postgres:local@127.0.0.1:5440";
const PORT = "3999";
const env = { ...process.env, DATABASE_URL: `${base}/book_app_test`, BASE_URL: `http://127.0.0.1:${PORT}`,
  // The AI service is replaced by a small stand-in inside tests/read.test.ts, so tests cost nothing.
  ANTHROPIC_API_KEY: "test", ANTHROPIC_BASE_URL: "http://127.0.0.1:3998" };

async function main() {
  if (!existsSync(".next/BUILD_ID")) throw new Error('Run "npm run build" first: the access tests use the built app.');
  const admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: `${base}/postgres` }) });
  await admin.$executeRawUnsafe("DROP DATABASE IF EXISTS book_app_test WITH (FORCE)");
  await admin.$executeRawUnsafe("CREATE DATABASE book_app_test");
  await admin.$disconnect();
  execSync("npx prisma migrate deploy", { env, stdio: "pipe" });
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", PORT], { env, stdio: ["ignore", "ignore", "inherit"] });
  try {
    for (let i = 0; ; i++) {
      if (await fetch(`${env.BASE_URL}/api/health`).then((r) => r.ok, () => false)) break;
      if (i > 60) throw new Error("The app didn't start.");
      await new Promise((r) => setTimeout(r, 250));
    }
    const files = readdirSync("tests").filter((f) => f.endsWith(".test.ts")).map((f) => `tests/${f}`);
    // One file at a time, because they share the test database.
    process.exitCode = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-concurrency=1", ...files], { env, stdio: "inherit" }).status ?? 1;
  } finally {
    server.kill();
  }
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; });
