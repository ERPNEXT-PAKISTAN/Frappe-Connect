import { auditEvents, type Database } from "@frappe-connect/database";

export async function writeAudit(
  db: Database,
  input: {
    actorUserId?: string;
    action: string;
    resource?: string;
    metadata?: Record<string, unknown>;
    ip?: string;
  },
): Promise<void> {
  await db.insert(auditEvents).values({
    actorUserId: input.actorUserId,
    action: input.action,
    resource: input.resource,
    metadata: input.metadata ?? {},
    ip: input.ip,
  });
}
