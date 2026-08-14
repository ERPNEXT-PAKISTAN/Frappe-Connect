import { describe, expect, it } from "vitest";
import { pingDatabase } from "@frappe-connect/database";

const url = process.env.DATABASE_URL;

describe.skipIf(!url)("database connectivity", () => {
  it("connects when DATABASE_URL is provided", async () => {
    const { createPool } = await import("@frappe-connect/database");
    const pool = createPool(url as string);
    try {
      expect(await pingDatabase(pool)).toBe(true);
    } finally {
      await pool.end();
    }
  });
});
