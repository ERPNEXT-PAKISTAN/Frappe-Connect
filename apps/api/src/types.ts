import type { Database, Pool } from "@frappe-connect/database";
import type { AppEnv } from "@frappe-connect/shared";

export type Actor = {
  id: string;
  email: string;
  name: string;
  role: string;
};

export type AppResources = {
  env: AppEnv;
  pool: Pool | null;
  db: Database | null;
};

declare module "fastify" {
  interface FastifyInstance {
    resources: AppResources;
  }

  interface FastifyRequest {
    actor?: Actor;
  }
}
