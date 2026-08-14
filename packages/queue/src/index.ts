import { and, asc, desc, eq, lte, sql } from "drizzle-orm";
import { jobs, type Database } from "@frappe-connect/database";

export type JobStatus =
  | "queued"
  | "processing"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "cancelled";

export type EnqueueInput = {
  type: string;
  payload?: Record<string, unknown>;
  runAt?: Date;
  priority?: number;
  maxAttempts?: number;
  idempotencyKey?: string;
};

export async function enqueue(db: Database, input: EnqueueInput) {
  if (input.idempotencyKey) {
    const existing = await db
      .select()
      .from(jobs)
      .where(eq(jobs.idempotencyKey, input.idempotencyKey))
      .limit(1);
    const found = existing[0];
    if (found) {
      return found;
    }
  }

  const inserted = await db
    .insert(jobs)
    .values({
      type: input.type,
      payload: input.payload ?? {},
      runAt: input.runAt ?? new Date(),
      priority: input.priority ?? 0,
      maxAttempts: input.maxAttempts ?? 8,
      idempotencyKey: input.idempotencyKey,
      status: "queued",
    })
    .returning();
  return inserted[0];
}

export async function claimNext(db: Database) {
  const now = new Date();
  const candidates = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.status, "queued"), lte(jobs.runAt, now)))
    .orderBy(desc(jobs.priority), asc(jobs.runAt))
    .limit(1);

  const job = candidates[0];
  if (!job) {
    return undefined;
  }

  const updated = await db
    .update(jobs)
    .set({
      status: "processing",
      attempts: sql`${jobs.attempts} + 1`,
      updatedAt: now,
    })
    .where(and(eq(jobs.id, job.id), eq(jobs.status, "queued")))
    .returning();
  return updated[0];
}

export async function completeJob(
  db: Database,
  id: string,
  status: Exclude<JobStatus, "queued" | "processing">,
) {
  await db
    .update(jobs)
    .set({ status, processedAt: new Date(), updatedAt: new Date() })
    .where(eq(jobs.id, id));
}

export async function failJob(db: Database, id: string, error: string, retryAt?: Date) {
  const rows = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  const job = rows[0];
  if (!job) {
    return;
  }
  const exhausted = job.attempts >= job.maxAttempts;
  await db
    .update(jobs)
    .set({
      status: exhausted ? "failed" : "queued",
      lastError: error,
      runAt: exhausted ? job.runAt : (retryAt ?? new Date(Date.now() + 2 ** job.attempts * 1000)),
      updatedAt: new Date(),
    })
    .where(eq(jobs.id, id));
}

export async function cancelJob(db: Database, id: string) {
  await db
    .update(jobs)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(jobs.id, id));
}
