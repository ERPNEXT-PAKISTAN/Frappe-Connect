export const APP_NAME = "frappe-connect";
export const APP_DISPLAY_NAME = "Frappe-Connect";
export const APP_VERSION = "0.3.0";
export const SCHEMA_VERSION = 2;

export const OPTIONAL_PROVIDERS = [
  "n8n",
  "waha",
  "telegram",
  "firebase",
  "slack",
  "discord",
  "ai",
  "ocr",
] as const;

export type OptionalProvider = (typeof OPTIONAL_PROVIDERS)[number];

export const HEALTH_PROVIDERS = [
  "erpnext",
  "n8n",
  "waha",
  "telegram",
  "firebase",
  "ai",
  "ocr",
] as const;

export type HealthProvider = (typeof HEALTH_PROVIDERS)[number];

export type ProviderHealthState = "disabled" | "enabled" | "configured" | "connected" | "error";
