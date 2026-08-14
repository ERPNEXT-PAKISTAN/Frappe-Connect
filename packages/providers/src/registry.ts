import {
  HEALTH_PROVIDERS,
  type AppEnv,
  type HealthProvider,
  type ProviderHealthState,
  providerFlags,
} from "@frappe-connect/shared";

export type ProviderDescriptor = {
  id: HealthProvider;
  title: string;
  optional: boolean;
  implemented: boolean;
  phase: string;
};

export const PROVIDER_CATALOG: ProviderDescriptor[] = [
  { id: "erpnext", title: "ERPNext", optional: false, implemented: false, phase: "Phase 5" },
  { id: "n8n", title: "n8n", optional: true, implemented: false, phase: "Phase 10" },
  { id: "waha", title: "WAHA", optional: true, implemented: false, phase: "Phase 7" },
  { id: "telegram", title: "Telegram", optional: true, implemented: false, phase: "Phase 11" },
  { id: "firebase", title: "Firebase", optional: true, implemented: false, phase: "Phase 12" },
  { id: "ai", title: "AI", optional: true, implemented: false, phase: "Phase 15" },
  { id: "ocr", title: "OCR", optional: true, implemented: false, phase: "Phase 16" },
];

export function healthForProviders(
  env: AppEnv,
  enabledOverrides?: Partial<Record<HealthProvider, boolean>>,
): Record<HealthProvider, ProviderHealthState> {
  const flags = { ...providerFlags(env) };
  if (enabledOverrides) {
    for (const id of HEALTH_PROVIDERS) {
      const override = enabledOverrides[id];
      if (override !== undefined) {
        flags[id] = override;
      }
    }
  }
  const result = {} as Record<HealthProvider, ProviderHealthState>;
  for (const id of HEALTH_PROVIDERS) {
    result[id] = flags[id] ? "enabled" : "disabled";
  }
  return result;
}

export function assertProviderIdle(id: HealthProvider, enabled: boolean): void {
  if (!enabled) {
    return;
  }
  throw new Error(
    `${id} is marked enabled but its connector is not implemented in this release. Disable it or wait for a later phase.`,
  );
}
