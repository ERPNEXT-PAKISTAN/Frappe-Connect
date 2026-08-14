import type { FastifyInstance } from "fastify";
import "../types.js";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { users } from "@frappe-connect/database";
import { verifyPassword } from "@frappe-connect/security";
import { assertNoSecretsInPayload } from "@frappe-connect/shared";
import { writeAudit } from "../services/audit.js";
import { createSession, destroySession, SESSION_COOKIE } from "../services/sessions.js";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function cookieSecure(appUrl?: string): boolean {
  return Boolean(appUrl?.startsWith("https://"));
}

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  app.post("/api/v1/auth/login", async (request, reply) => {
    const { db, env } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }
    const email = parsed.data.email.trim().toLowerCase();
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = rows[0];
    const ok =
      user &&
      !user.disabled &&
      user.passwordHash &&
      (await verifyPassword(parsed.data.password, user.passwordHash));
    if (!ok || !user) {
      return reply.code(401).send({ error: "invalid_credentials" });
    }
    const session = await createSession(db, user.id, {
      ip: request.ip,
      userAgent: request.headers["user-agent"],
    });
    await writeAudit(db, {
      actorUserId: user.id,
      action: "auth.login",
      resource: "session",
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
    return body;
  });

  app.post("/api/v1/auth/logout", async (request, reply) => {
    const { db, env } = app.resources;
    if (db) {
      const token = request.cookies[SESSION_COOKIE];
      if (token) {
        await destroySession(db, token);
      }
      if (request.actor) {
        await writeAudit(db, {
          actorUserId: request.actor.id,
          action: "auth.logout",
          resource: "session",
          ip: request.ip,
        });
      }
    }
    reply.clearCookie(SESSION_COOKIE, { path: "/", secure: cookieSecure(env.APP_URL) });
    return { ok: true };
  });

  app.get("/api/v1/auth/me", async (request, reply) => {
    if (!request.actor) {
      return reply.code(401).send({ error: "unauthenticated" });
    }
    const body = { user: request.actor };
    assertNoSecretsInPayload(body);
    return body;
  });
}
