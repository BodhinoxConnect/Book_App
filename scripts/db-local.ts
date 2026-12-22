// A small PostgreSQL for this computer only, for when Docker isn't installed.
// Same address as the book-app-db container in the setup guide, so .env works with either.
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";

const pg = new EmbeddedPostgres({
  databaseDir: ".localdb",
  user: "postgres",
  password: "local",
  port: 5440,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
  onLog: () => {},
});

async function main() {
  const fresh = !existsSync(".localdb/PG_VERSION");
  if (fresh) await pg.initialise();
  await pg.start();
  if (fresh) await pg.createDatabase("book_app");
  console.log("Local database is running on 127.0.0.1:5440. Press Ctrl+C to stop it.");
  setInterval(() => {}, 1 << 30);
}
main().catch((e) => { console.error(e); process.exit(1); });
