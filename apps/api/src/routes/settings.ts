import type { FastifyInstance } from "fastify";
import "../types.js";
import { z } from "zod";
import { pingDatabase } from "@frappe-connect/database";
import { INTEGRATION_DEFINITIONS, SETTINGS_NAV } from "@frappe-connect/providers";
import { assertNoSecretsInPayload } from "@frappe-connect/shared";
import { writeAudit } from "../services/audit.js";
import {
  getIntegrationView,
  getSetting,
  listIntegrationViews,
  putSetting,
  testConnectionMessage,
  upsertIntegration,
} from "../services/integrations.js";

const patchSchema = z.object({
  enabled: z.boolean().optional(),
  config: z.record(z.unknown()).optional(),
  secrets: z.record(z.union([z.string(), z.null()])).optional(),
});

const generalSchema = z.object({
  deploymentMode: z.enum(["docker", "native", "mixed", "remote"]).optional(),
});

export async function registerSettingsRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/settings/catalog", async () => {
    const body = {
      nav: SETTINGS_NAV,
      integrations: INTEGRATION_DEFINITIONS.map((item) => ({
        id: item.id,
        title: item.title,
        group: item.group,
        optional: item.optional,
        implemented: item.implemented,
        phase: item.phase,
        description: item.description,
      })),
    };
    assertNoSecretsInPayload(body);
    return body;
  });

  app.get("/api/v1/settings/general", async (request, reply) => {
    const { db, env } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const deploymentMode = (await getSetting(db, "deployment_mode")) ?? env.DEPLOYMENT_MODE;
    const body = {
      deploymentMode,
      appUrl: env.APP_URL ?? `http://127.0.0.1:${env.APP_PORT}`,
      nodeEnv: env.NODE_ENV,
      database: {
        configured: true,
        passwordConfigured: true,
        display: "••••••••••••",
      },
    };
    assertNoSecretsInPayload(body);
    return body;
  });

  app.patch("/api/v1/settings/general", async (request, reply) => {
    const { db } = app.resources;
    if (!db || !request.actor) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const parsed = generalSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }
    if (parsed.data.deploymentMode) {
      await putSetting(db, "deployment_mode", parsed.data.deploymentMode);
    }
    await writeAudit(db, {
      actorUserId: request.actor.id,
      action: "settings.general.update",
      resource: "settings",
      ip: request.ip,
    });
    return { ok: true };
  });

  app.get("/api/v1/settings/integrations", async (_request, reply) => {
    const { db } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const integrations = await listIntegrationViews(db);
    return { integrations };
  });

  app.get("/api/v1/settings/integrations/:provider", async (request, reply) => {
    const { db } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const provider = (request.params as { provider: string }).provider;
    const view = await getIntegrationView(db, provider);
    if (!view) {
      return reply.code(404).send({ error: "unknown_provider" });
    }
    return { integration: view };
  });

  app.patch("/api/v1/settings/integrations/:provider", async (request, reply) => {
    const { db, env } = app.resources;
    if (!db || !request.actor) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const provider = (request.params as { provider: string }).provider;
    const parsed = patchSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }
    try {
      const view = await upsertIntegration(db, env.FRAPPE_CONNECT_ENCRYPTION_KEY, provider, parsed.data);
      await writeAudit(db, {
        actorUserId: request.actor.id,
        action: "settings.integration.update",
        resource: provider,
        metadata: {
          enabled: parsed.data.enabled,
          secretKeys: parsed.data.secrets ? Object.keys(parsed.data.secrets) : [],
        },
        ip: request.ip,
      });
      return { integration: view };
    } catch (error) {
      const message = error instanceof Error ? error.message : "update_failed";
      if (message === "unknown_provider") {
        return reply.code(404).send({ error: "unknown_provider" });
      }
      throw error;
    }
  });

  app.post("/api/v1/settings/integrations/:provider/test", async (request, reply) => {
    const { db, pool } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const provider = (request.params as { provider: string }).provider;
    if (provider === "database") {
      const ok = pool ? await pingDatabase(pool) : false;
      return { ok, status: ok ? "ok" : "error", polled: true, target: "frappe-connect-postgres" };
    }
    const view = await getIntegrationView(db, provider);
    if (!view) {
      return reply.code(404).send({ error: "unknown_provider" });
    }
    return testConnectionMessage(view);
  });
}
