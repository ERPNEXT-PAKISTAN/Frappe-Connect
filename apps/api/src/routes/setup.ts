import type { FastifyInstance } from "fastify";
import "../types.js";
import { z } from "zod";
import { users } from "@frappe-connect/database";
import { hashPassword } from "@frappe-connect/security";
import { assertNoSecretsInPayload } from "@frappe-connect/shared";
import { writeAudit } from "../services/audit.js";
import { createSession, SESSION_COOKIE } from "../services/sessions.js";
import { putSetting, upsertIntegration } from "../services/integrations.js";

const adminSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(12).max(200),
});

const finishSchema = z.object({
  deploymentMode: z.enum(["docker", "native", "mixed", "remote"]).optional(),
  enabledProviders: z.array(z.string()).optional(),
});

function cookieSecure(appUrl?: string): boolean {
  return Boolean(appUrl?.startsWith("https://"));
}

export async function registerSetupRoutes(app: FastifyInstance): Promise<void> {
  app.get("/api/v1/setup/status", async (_request, reply) => {
    const { db } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
    const userCount = existingUsers.length;
    const body = {
      needsSetup: userCount === 0,
      hasAdmin: userCount > 0,
    };
    assertNoSecretsInPayload(body);
    return body;
  });

  app.post("/api/v1/setup/admin", async (request, reply) => {
    const { db, env } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const existingUsers = await db.select({ id: users.id }).from(users).limit(1);
    if (existingUsers.length > 0) {
      return reply.code(409).send({ error: "setup_already_completed" });
    }
    const parsed = adminSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "invalid_request",
        details: parsed.error.issues.map((issue) => issue.message),
      });
    }
    const email = parsed.data.email.trim().toLowerCase();
    const passwordHash = await hashPassword(parsed.data.password);
    const inserted = await db
      .insert(users)
      .values({
        email,
        name: parsed.data.name,
        passwordHash,
        role: "admin",
      })
      .returning();
    const user = inserted[0];
    if (!user) {
      return reply.code(500).send({ error: "setup_failed" });
    }
    const session = await createSession(db, user.id, {
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    });
    await writeAudit(db, {
      actorUserId: user.id,
      action: "setup.admin",
      resource: "users",
      ip: request.ip,
    });
    reply.setCookie(SESSION_COOKIE, session.token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: cookieSecure(env.APP_URL),
      expires: session.expiresAt,
    });
    const body = { user: { id: user.id, email: user.email, name: user.name, role: user.role } };
    assertNoSecretsInPayload(body);
    return reply.code(201).send(body);
  });

  app.post("/api/v1/setup/finish", async (request, reply) => {
    const { db, env } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    if (!request.actor) {
      return reply.code(401).send({ error: "unauthenticated" });
    }
    const parsed = finishSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }
    if (parsed.data.deploymentMode) {
      await putSetting(db, "deployment_mode", parsed.data.deploymentMode);
    }
    for (const provider of parsed.data.enabledProviders ?? []) {
      await upsertIntegration(db, env.FRAPPE_CONNECT_ENCRYPTION_KEY, provider, { enabled: true });
    }
    await putSetting(db, "wizard_completed", true);
    await putSetting(db, "setup_completed", true);
    await writeAudit(db, {
      actorUserId: request.actor.id,
      action: "setup.finish",
      resource: "settings",
      metadata: {
        deploymentMode: parsed.data.deploymentMode,
        enabledProviders: parsed.data.enabledProviders ?? [],
      },
      ip: request.ip,
    });
    return { ok: true };
  });
}
