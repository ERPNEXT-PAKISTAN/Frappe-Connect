import { loadEnv } from "@frappe-connect/shared";
import { runMigrations } from "@frappe-connect/database";
import { buildApp } from "./app.js";

async function main(): Promise<void> {
  const env = loadEnv(process.env);
  await runMigrations(env.DATABASE_URL);
  const { app } = await buildApp(env);
  const address = await app.listen({ host: env.APP_HOST, port: env.APP_PORT });
  app.log.info(`Frappe-Connect listening on ${address}`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "startup failed";
  console.error(message);
  process.exit(1);
});
