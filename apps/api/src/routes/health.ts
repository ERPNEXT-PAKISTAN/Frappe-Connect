import type { FastifyInstance } from "fastify";
import {
  APP_VERSION,
  SCHEMA_VERSION,
  assertNoSecretsInPayload,
  type AppEnv,
} from "@frappe-connect/shared";
import { pingDatabase, type Database, type Pool } from "@frappe-connect/database";
import { healthForProviders } from "@frappe-connect/providers";
import { enabledOverridesFromDb } from "../services/integrations.js";

export async function registerHealthRoutes(
  app: FastifyInstance,
  deps: { env: AppEnv; pool: Pool | null; db: Database | null },
): Promise<void> {
  app.get("/api/v1/health", async (_request, reply) => {
    let database: "ok" | "error" = "error";
    if (deps.pool) {
      try {
        database = (await pingDatabase(deps.pool)) ? "ok" : "error";
      } catch {
        database = "error";
      }
    }

    let overrides;
    if (deps.db) {
      try {
        overrides = await enabledOverridesFromDb(deps.db);
      } catch {
        overrides = undefined;
      }
    }

    const providers = healthForProviders(deps.env, overrides);
    const status = database === "ok" ? "ok" : "error";
    const body = {
      status,
      app: "ok" as const,
      database,
      version: APP_VERSION,
      providers,
    };
    assertNoSecretsInPayload(body);
    const code = status === "ok" ? 200 : 503;
    return reply.code(code).send(body);
  });

  app.get("/api/v1/status", async (_request, reply) => {
    let database: "ok" | "error" = "error";
    if (deps.pool) {
      try {
        database = (await pingDatabase(deps.pool)) ? "ok" : "error";
      } catch {
        database = "error";
      }
    }

    let overrides;
    if (deps.db) {
      try {
        overrides = await enabledOverridesFromDb(deps.db);
      } catch {
        overrides = undefined;
      }
    }

    const body = {
      app: "ok" as const,
      name: "Frappe-Connect",
      version: APP_VERSION,
      schemaVersion: SCHEMA_VERSION,
      deploymentMode: deps.env.DEPLOYMENT_MODE,
      database,
      providers: healthForProviders(deps.env, overrides),
      notes: {
        erpnext: "Connector lands in a later phase. Credentials may be stored; ERPNext is not called yet.",
        optional:
          "n8n, WAHA, Telegram, Firebase, Slack, Discord, AI, and OCR are optional and disabled by default.",
      },
    };
    assertNoSecretsInPayload(body);
    return reply.send(body);
  });
}
