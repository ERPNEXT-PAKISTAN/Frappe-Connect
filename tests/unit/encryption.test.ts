import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, parseEncryptedMeta } from "@frappe-connect/security";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("AES-256-GCM secret encryption", () => {
  it("round-trips plaintext", () => {
    const payload = encryptSecret("erpnext-api-secret", KEY);
    expect(decryptSecret(payload, KEY)).toBe("erpnext-api-secret");
  });

  it("uses a unique nonce each time", () => {
    const a = encryptSecret("same", KEY);
    const b = encryptSecret("same", KEY);
    expect(a).not.toBe(b);
    expect(decryptSecret(a, KEY)).toBe("same");
    expect(decryptSecret(b, KEY)).toBe("same");
  });

  it("records a key version", () => {
    const payload = encryptSecret("x", KEY, 3);
    expect(parseEncryptedMeta(payload).keyVersion).toBe(3);
    expect(parseEncryptedMeta(payload).version).toBe("v1");
  });

  it("rejects tampering via the auth tag", () => {
    const payload = encryptSecret("hello", KEY);
    const parts = payload.split(":");
    parts[3] = parts[3]?.replace(/.$/, parts[3].endsWith("a") ? "b" : "a") ?? "x";
    expect(() => decryptSecret(parts.join(":"), KEY)).toThrow();
  });

  it("does not embed the master key in the ciphertext", () => {
    const payload = encryptSecret("hello", KEY);
    expect(payload.includes(KEY)).toBe(false);
  });
});
