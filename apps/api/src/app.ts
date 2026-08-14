import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import fastifyStatic from "@fastify/static";
import { createDb, createPool } from "@frappe-connect/database";
import { type AppEnv } from "@frappe-connect/shared";
import type { AppResources } from "./types.js";
import { registerHealthRoutes } from "./routes/health.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerSetupRoutes } from "./routes/setup.js";
import { registerSettingsRoutes } from "./routes/settings.js";
import { registerAuthGuard } from "./plugins/auth.js";

export type { AppResources } from "./types.js";

const SECRET_PATHS = [
  "ERPNEXT_API_KEY",
  "ERPNEXT_API_SECRET",
  "N8N_API_KEY",
  "WAHA_API_KEY",
  "DATABASE_URL",
  "FRAPPE_CONNECT_ENCRYPTION_KEY",
  "SESSION_SECRET",
  "POSTGRES_PASSWORD",
  "*.password",
  "*.token",
  "*.secret",
  "*.apiKey",
  "*.apiSecret",
];

function webDistPath(): string | null {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(here, "..", "..", "web", "dist"),
    join(here, "..", "..", "..", "apps", "web", "dist"),
  ];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "index.html"))) {
      return candidate;
    }
  }
  return null;
}

export async function buildApp(env: AppEnv, pool?: AppResources["pool"]): Promise<{
  app: FastifyInstance;
  resources: AppResources;
}> {
  const resolvedPool = pool === undefined ? createPool(env.DATABASE_URL) : pool;
  const db = resolvedPool ? createDb(resolvedPool) : null;

  const app = Fastify({
    logger: {
      level: env.NODE_ENV === "production" ? "info" : "debug",
      redact: {
        paths: SECRET_PATHS,
        censor: "[redacted]",
      },
    },
  });

  await app.register(cookie);
  await app.register(cors, {
    origin: env.NODE_ENV === "production" ? false : true,
    credentials: true,
  });

  const resources: AppResources = { env, pool: resolvedPool, db };
  app.decorate("resources", resources);

  await registerAuthGuard(app);
  await registerHealthRoutes(app, resources);
  await registerSetupRoutes(app);
  await registerAuthRoutes(app);
  await registerSettingsRoutes(app);

  const webRoot = webDistPath();
  if (webRoot) {
    await app.register(fastifyStatic, {
      root: webRoot,
      wildcard: false,
    });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith("/api/")) {
        return reply.code(404).send({ error: "not_found" });
      }
      return reply.sendFile("index.html");
    });
  }

  return { app, resources };
}

export async function closeApp(resources: AppResources, app: FastifyInstance): Promise<void> {
  await app.close();
  if (resources.pool) {
    await resources.pool.end();
  }
}
