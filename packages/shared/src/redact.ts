const SECRET_KEY = /password|secret|token|api[_-]?key|private[_-]?key|credential|authorization|encryption_key|database_url/i;

const MASKED = /^[•*]+$|^\[redacted\]$/i;

export function isSecretKey(key: string): boolean {
  return SECRET_KEY.test(key);
}

export function maskSecret(_value?: string | null): string {
  return "••••••••••••";
}

export function collectSecretLeaks(value: unknown, path = "$"): string[] {
  const leaks: string[] = [];
  if (value === null || value === undefined) {
    return leaks;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      leaks.push(...collectSecretLeaks(item, `${path}[${index}]`));
    });
    return leaks;
  }
  if (typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      const next = `${path}.${key}`;
      if (isSecretKey(key)) {
        if (typeof nested === "string" && nested.length > 0 && !MASKED.test(nested) && nested !== "disabled") {
          leaks.push(next);
        }
      } else {
        leaks.push(...collectSecretLeaks(nested, next));
      }
    }
  }
  return leaks;
}

export function assertNoSecretsInPayload(value: unknown): void {
  const leaks = collectSecretLeaks(value);
  if (leaks.length > 0) {
    throw new Error(`Refusing to expose secret fields: ${leaks.join(", ")}`);
  }
}
