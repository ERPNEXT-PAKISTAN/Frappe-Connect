import { loadEnv } from "@frappe-connect/shared";
import { createDb, createPool } from "@frappe-connect/database";
import { claimNext } from "@frappe-connect/queue";

/**
 * Phase 1 worker: database-backed queue consumer with no provider side effects.
 * Not started by default Compose (core is app + postgres only).
 */
async function main(): Promise<void> {
  const env = loadEnv(process.env);
  const pool = createPool(env.DATABASE_URL);
  const db = createDb(pool);
  process.stdout.write("Frappe-Connect worker started (idle). No optional providers loaded.\n");

  const timer = setInterval(() => {
    void claimNext(db).then((job) => {
      if (job) {
        process.stdout.write(`Claimed job ${job.id} type=${job.type} (no handler in Phase 1)\n`);
      }
    }).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "worker error";
      console.error(message);
    });
  }, 5000);

  const shutdown = async () => {
    clearInterval(timer);
    await pool.end();
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown());
  process.on("SIGINT", () => void shutdown());
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "worker failed";
  console.error(message);
  process.exit(1);
});
