import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema/index.js";

export type Database = NodePgDatabase<typeof schema>;

export function createPool(connectionString: string): Pool {
  return new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 8_000,
  });
}

export function createDb(pool: Pool): Database {
  return drizzle(pool, { schema });
}

export async function pingDatabase(pool: Pool): Promise<boolean> {
  const result = await pool.query("select 1 as ok");
  return result.rows[0]?.ok === 1;
}
