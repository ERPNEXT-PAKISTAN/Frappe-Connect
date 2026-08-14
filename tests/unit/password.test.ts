import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@frappe-connect/security";

describe("password hashing", () => {
  it("round-trips a password", async () => {
    const stored = await hashPassword("correct-horse-battery");
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct-horse-battery", stored)).toBe(true);
    expect(await verifyPassword("wrong-password-value", stored)).toBe(false);
  });

  it("rejects short passwords", async () => {
    await expect(hashPassword("short")).rejects.toThrow(/12/);
  });
});
