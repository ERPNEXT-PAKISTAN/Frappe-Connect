import { maskSecret } from "@frappe-connect/shared";

export function publicSecretView(_storedCiphertext?: string | null): { configured: boolean; display: string } {
  const configured = Boolean(_storedCiphertext && _storedCiphertext.length > 0);
  return {
    configured,
    display: configured ? maskSecret() : "",
  };
}

export { maskSecret };
