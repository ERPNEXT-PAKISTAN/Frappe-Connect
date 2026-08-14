import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import "../types.js";
import { actorFromToken, SESSION_COOKIE } from "../services/sessions.js";

const PUBLIC_ROUTES: Array<{ method: string; path: string }> = [
  { method: "GET", path: "/api/v1/health" },
  { method: "GET", path: "/api/v1/status" },
  { method: "GET", path: "/api/v1/setup/status" },
  { method: "POST", path: "/api/v1/setup/admin" },
  { method: "POST", path: "/api/v1/auth/login" },
  { method: "GET", path: "/api/v1/settings/catalog" },
];

function normalizePath(url: string): string {
  return url.split("?")[0] ?? url;
}

function isPublic(method: string, path: string): boolean {
  return PUBLIC_ROUTES.some((route) => route.method === method && route.path === path);
}

export async function registerAuthGuard(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", async (request: FastifyRequest, reply: FastifyReply) => {
    const path = normalizePath(request.url);
    if (!path.startsWith("/api/")) {
      return;
    }
    if (isPublic(request.method, path)) {
      return;
    }

    const { db } = app.resources;
    if (!db) {
      return reply.code(503).send({ error: "database_unavailable" });
    }

    const token = request.cookies[SESSION_COOKIE];
    if (!token) {
      return reply.code(401).send({ error: "unauthenticated" });
    }
    const actor = await actorFromToken(db, token);
    if (!actor) {
      return reply.code(401).send({ error: "unauthenticated" });
    }
    request.actor = actor;
  });
}
