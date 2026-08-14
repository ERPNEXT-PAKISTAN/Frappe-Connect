import { and, eq } from "drizzle-orm";
import {
  encryptedSecrets,
  integrationSettings,
  settings,
  type Database,
} from "@frappe-connect/database";
import { encryptSecret, decryptSecret, publicSecretView } from "@frappe-connect/security";
import {
  INTEGRATION_DEFINITIONS,
  getIntegrationDefinition,
  type IntegrationDefinition,
} from "@frappe-connect/providers";
import { HEALTH_PROVIDERS, type HealthProvider, type ProviderHealthState } from "@frappe-connect/shared";
import { assertNoSecretsInPayload } from "@frappe-connect/shared";

export type IntegrationPublicView = {
  id: string;
  title: string;
  group: string;
  optional: boolean;
  implemented: boolean;
  phase: string;
  description: string;
  installHint?: string;
  enabled: boolean;
  status: string;
  lastSuccessAt: string | null;
  lastError: string | null;
  config: Record<string, unknown>;
  secrets: Record<string, { configured: boolean; display: string }>;
  configFields: IntegrationDefinition["configFields"];
  secretFields: IntegrationDefinition["secretFields"];
};

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export async function listIntegrationViews(db: Database): Promise<IntegrationPublicView[]> {
  const rows = await db.select().from(integrationSettings);
  const secrets = await db.select().from(encryptedSecrets);
  const byProvider = new Map(rows.map((row) => [row.provider, row]));
  const views = INTEGRATION_DEFINITIONS.map((definition) => {
    const row = byProvider.get(definition.id);
    const providerSecrets = secrets.filter((item) => item.provider === definition.id);
    return toView(definition, row, providerSecrets);
  });
  assertNoSecretsInPayload(views);
  return views;
}

export async function getIntegrationView(
  db: Database,
  provider: string,
): Promise<IntegrationPublicView | undefined> {
  const definition = getIntegrationDefinition(provider);
  if (!definition) {
    return undefined;
  }
  const rows = await db.select().from(integrationSettings).where(eq(integrationSettings.provider, provider)).limit(1);
  const secrets = await db.select().from(encryptedSecrets).where(eq(encryptedSecrets.provider, provider));
  const view = toView(definition, rows[0], secrets);
  assertNoSecretsInPayload(view);
  return view;
}

function toView(
  definition: IntegrationDefinition,
  row: typeof integrationSettings.$inferSelect | undefined,
  secrets: Array<{ name: string; ciphertext: string }>,
): IntegrationPublicView {
  const secretMap = new Map(secrets.map((item) => [item.name, item.ciphertext]));
  const presented: Record<string, { configured: boolean; display: string }> = {};
  for (const field of definition.secretFields) {
    presented[field.key] = publicSecretView(secretMap.get(field.key));
  }
  const enabled = row?.enabled ?? false;
  return {
    id: definition.id,
    title: definition.title,
    group: definition.group,
    optional: definition.optional,
    implemented: definition.implemented,
    phase: definition.phase,
    description: definition.description,
    installHint: definition.installHint,
    enabled,
    status: row?.status ?? (enabled ? "enabled" : "disabled"),
    lastSuccessAt: row?.lastSuccessAt?.toISOString() ?? null,
    lastError: row?.lastError ?? null,
    config: asRecord(row?.config),
    secrets: presented,
    configFields: definition.configFields,
    secretFields: definition.secretFields,
  };
}

export async function upsertIntegration(
  db: Database,
  masterKey: string,
  provider: string,
  patch: {
    enabled?: boolean;
    config?: Record<string, unknown>;
    secrets?: Record<string, string | null>;
  },
): Promise<IntegrationPublicView> {
  const definition = getIntegrationDefinition(provider);
  if (!definition) {
    throw new Error("unknown_provider");
  }

  const existing = await db
    .select()
    .from(integrationSettings)
    .where(eq(integrationSettings.provider, provider))
    .limit(1);
  const current = existing[0];
  const enabled = patch.enabled ?? current?.enabled ?? false;
  const config = { ...asRecord(current?.config), ...(patch.config ?? {}) };
  let status = "disabled";
  if (enabled) {
    if (current?.status === "connected" || current?.status === "error" || current?.status === "configured") {
      status = current.status;
    } else {
      status = "enabled";
    }
  }

  if (current) {
    await db
      .update(integrationSettings)
      .set({
        enabled,
        config,
        status,
        lastError: enabled ? current.lastError : null,
        updatedAt: new Date(),
      })
      .where(eq(integrationSettings.id, current.id));
  } else {
    await db.insert(integrationSettings).values({
      provider,
      enabled,
      config,
      status,
    });
  }

  if (patch.secrets) {
    for (const [name, value] of Object.entries(patch.secrets)) {
      const allowed = definition.secretFields.some((field) => field.key === name);
      if (!allowed) {
        continue;
      }
      if (value === undefined) {
        continue;
      }
      if (value === null || value === "") {
        await db
          .delete(encryptedSecrets)
          .where(and(eq(encryptedSecrets.provider, provider), eq(encryptedSecrets.name, name)));
        continue;
      }
      const ciphertext = encryptSecret(value, masterKey);
      const found = await db
        .select()
        .from(encryptedSecrets)
        .where(and(eq(encryptedSecrets.provider, provider), eq(encryptedSecrets.name, name)))
        .limit(1);
      if (found[0]) {
        await db
          .update(encryptedSecrets)
          .set({ ciphertext, keyVersion: 1, updatedAt: new Date() })
          .where(eq(encryptedSecrets.id, found[0].id));
      } else {
        await db.insert(encryptedSecrets).values({
          provider,
          name,
          ciphertext,
          keyVersion: 1,
        });
      }
    }
  }

  const view = await getIntegrationView(db, provider);
  if (!view) {
    throw new Error("unknown_provider");
  }
  return view;
}

export async function providerHealthFromDb(
  db: Database,
): Promise<Partial<Record<HealthProvider, ProviderHealthState>>> {
  const rows = await db.select().from(integrationSettings);
  const states: Partial<Record<HealthProvider, ProviderHealthState>> = {};
  for (const row of rows) {
    if (!(HEALTH_PROVIDERS as readonly string[]).includes(row.provider)) {
      continue;
    }
    const id = row.provider as HealthProvider;
    if (!row.enabled) {
      states[id] = "disabled";
    } else if (row.status === "connected" || row.status === "error" || row.status === "configured") {
      states[id] = row.status;
    } else {
      states[id] = "enabled";
    }
  }
  return states;
}

export async function enabledOverridesFromDb(
  db: Database,
): Promise<Partial<Record<HealthProvider, boolean>>> {
  const rows = await db.select().from(integrationSettings);
  const overrides: Partial<Record<HealthProvider, boolean>> = {};
  for (const row of rows) {
    if ((HEALTH_PROVIDERS as readonly string[]).includes(row.provider)) {
      overrides[row.provider as HealthProvider] = row.enabled;
    }
  }
  return overrides;
}

export async function readDecryptedSecrets(
  db: Database,
  provider: string,
  masterKey: string,
): Promise<Record<string, string>> {
  const rows = await db.select().from(encryptedSecrets).where(eq(encryptedSecrets.provider, provider));
  const out: Record<string, string> = {};
  for (const row of rows) {
    out[row.name] = decryptSecret(row.ciphertext, masterKey);
  }
  return out;
}

export async function recordConnectionResult(
  db: Database,
  provider: string,
  result: { ok: boolean; error?: string },
): Promise<void> {
  if (result.ok) {
    await db
      .update(integrationSettings)
      .set({
        status: "connected",
        lastSuccessAt: new Date(),
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(integrationSettings.provider, provider));
    return;
  }
  await db
    .update(integrationSettings)
    .set({
      status: "error",
      lastError: result.error ?? "connection failed",
      updatedAt: new Date(),
    })
    .where(eq(integrationSettings.provider, provider));
}

export async function getSetting(db: Database, key: string): Promise<unknown> {
  const rows = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return rows[0]?.value;
}

export async function putSetting(db: Database, key: string, value: unknown): Promise<void> {
  const existing = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  if (existing[0]) {
    await db.update(settings).set({ value, updatedAt: new Date() }).where(eq(settings.key, key));
    return;
  }
  await db.insert(settings).values({ key, value });
}

export function testConnectionMessage(view: IntegrationPublicView): {
  ok: boolean;
  status: string;
  polled: false;
  message: string;
} {
  if (!view.enabled) {
    return {
      ok: true,
      status: "disabled",
      polled: false,
      message: `${view.title} is disabled. Live checks are not run.`,
    };
  }
  return {
    ok: false,
    status: "not_implemented",
    polled: false,
    message: `${view.title} live connection tests are not implemented yet (${view.phase}). Settings were saved locally; no external service was contacted.`,
  };
}
