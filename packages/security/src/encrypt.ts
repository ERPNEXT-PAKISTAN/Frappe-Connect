import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { resolveMasterKey } from "./keys.js";

const ALGO = "aes-256-gcm";
const IV_LENGTH = 12;
const VERSION = "v1";

export type EncryptedSecret = {
  version: typeof VERSION;
  keyVersion: number;
  ciphertext: string;
};

function encodePart(buf: Buffer): string {
  return buf.toString("base64url");
}

function decodePart(value: string, label: string): Buffer {
  const buf = Buffer.from(value, "base64url");
  if (buf.length === 0) {
    throw new Error(`Invalid encrypted payload (${label})`);
  }
  return buf;
}

/**
 * Authenticated encryption. Format:
 *   v1:<keyVersion>:<iv>:<ciphertext>:<tag>
 * Unique 96-bit nonce per value. Master key is never stored in the payload.
 */
export function encryptSecret(
  plaintext: string,
  masterKey: string,
  keyVersion = 1,
): string {
  if (typeof plaintext !== "string") {
    throw new Error("Plaintext must be a string");
  }
  const key = resolveMasterKey(masterKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, String(keyVersion), encodePart(iv), encodePart(ciphertext), encodePart(tag)].join(":");
}

export function decryptSecret(payload: string, masterKey: string): string {
  const parts = payload.split(":");
  if (parts.length !== 5 || parts[0] !== VERSION) {
    throw new Error("Unsupported or corrupt secret payload");
  }
  const [, , ivB64, dataB64, tagB64] = parts;
  if (!ivB64 || !dataB64 || !tagB64) {
    throw new Error("Unsupported or corrupt secret payload");
  }
  const key = resolveMasterKey(masterKey);
  const iv = decodePart(ivB64, "iv");
  const data = decodePart(dataB64, "data");
  const tag = decodePart(tagB64, "tag");
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(data), decipher.final()]);
  return plain.toString("utf8");
}

export function parseEncryptedMeta(payload: string): Pick<EncryptedSecret, "version" | "keyVersion"> {
  const parts = payload.split(":");
  if (parts.length !== 5 || parts[0] !== VERSION) {
    throw new Error("Unsupported or corrupt secret payload");
  }
  const keyVersion = Number(parts[1]);
  if (!Number.isInteger(keyVersion) || keyVersion < 1) {
    throw new Error("Invalid key version");
  }
  return { version: VERSION, keyVersion };
}
