import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim() ?? "";
const files = (await readdir("migrations").catch(() => []))
  .filter((f) => f.endsWith(".sql"))
  .sort();
if (url === "" || files.length === 0) {
  console.log("migrate: nothing to do");
  process.exit(0);
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url });
await client.connect();

async function pending() {
  const exists = await client.query("select to_regclass('schema_migrations')::text as table");
  if (!exists.rows[0]?.table) return files;
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  return files.filter((f) => !done.has(f));
}

try {
  if ((await pending()).length === 0) {
    console.log("migrate: up to date");
  } else {
    await client.query("set lock_timeout = '60s'");
    await client.query("begin");
    try {
      await client.query("select pg_advisory_xact_lock(7272742)");
      await client.query(
        "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
      );
      for (const file of await pending()) {
        await client.query(await readFile(`migrations/${file}`, "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [file]);
        console.log(`migrate: applied ${file}`);
      }
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
} finally {
  await client.end();
}
