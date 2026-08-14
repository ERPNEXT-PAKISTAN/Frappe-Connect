import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Pool } from "pg";

const BOOTSTRAP = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  id text PRIMARY KEY,
  checksum text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
);
`;

function migrationsFolder(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "..", "drizzle");
}

function checksum(contents: string): string {
  return createHash("sha256").update(contents).digest("hex");
}

export async function runMigrations(connectionString: string): Promise<string[]> {
  const pool = new Pool({ connectionString });
  const applied: string[] = [];
  try {
    await pool.query(BOOTSTRAP);
    const folder = migrationsFolder();
    const files = (await readdir(folder))
      .filter((name) => name.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const sql = await readFile(join(folder, file), "utf8");
      const sum = checksum(sql);
      const existing = await pool.query<{ checksum: string }>(
        "select checksum from schema_migrations where id = $1",
        [file],
      );
      if (existing.rowCount && existing.rows[0]) {
        if (existing.rows[0].checksum !== sum) {
          throw new Error(`Migration ${file} has changed after it was applied. Refusing to continue.`);
        }
        continue;
      }
      await pool.query("begin");
      try {
        await pool.query(sql);
        await pool.query("insert into schema_migrations (id, checksum) values ($1, $2)", [file, sum]);
        await pool.query("commit");
        applied.push(file);
      } catch (error) {
        await pool.query("rollback");
        throw error;
      }
    }
    return applied;
  } finally {
    await pool.end();
  }
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("Frappe-Connect cannot migrate: DATABASE_URL is required");
  }
  const applied = await runMigrations(url);
  if (applied.length === 0) {
    process.stdout.write("Database schema is up to date.\n");
    return;
  }
  process.stdout.write(`Applied migrations: ${applied.join(", ")}\n`);
}

const invoked = Boolean(process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]);
if (invoked) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "unknown migration error";
    console.error(message);
    process.exit(1);
  });
}
