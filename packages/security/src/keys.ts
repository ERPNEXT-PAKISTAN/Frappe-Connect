import { createHash, timingSafeEqual } from "node:crypto";

const RAW_BYTES = 32;

function decodeHex(value: string): Buffer | null {
  if (!/^[0-9a-fA-F]+$/.test(value) || value.length !== RAW_BYTES * 2) {
    return null;
  }
  return Buffer.from(value, "hex");
}

function decodeBase64(value: string): Buffer | null {
  try {
    const buf = Buffer.from(value, "base64");
    return buf.length === RAW_BYTES ? buf : null;
  } catch {
    return null;
  }
}

/**
 * Resolve FRAPPE_CONNECT_ENCRYPTION_KEY to a 32-byte AES key.
 * Prefer 64-char hex or 32-byte base64. Other strings ≥32 chars are SHA-256 hashed.
 */
export function resolveMasterKey(secret: string): Buffer {
  if (!secret || secret.length < 32) {
    throw new Error("FRAPPE_CONNECT_ENCRYPTION_KEY must be at least 32 characters");
  }
  return decodeHex(secret) ?? decodeBase64(secret) ?? createHash("sha256").update(secret, "utf8").digest();
}

export function keysEqual(a: Buffer, b: Buffer): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}
