import { z } from "zod";

const boolish = z
  .union([z.boolean(), z.string(), z.undefined(), z.null()])
  .transform((value) => {
    if (value === true || value === "true" || value === "1" || value === "yes") {
      return true;
    }
    return false;
  });

const optionalUrl = z
  .string()
  .optional()
  .transform((value) => {
    if (!value || value.trim() === "") {
      return undefined;
    }
    return value.trim();
  });

export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_HOST: z.string().min(1).default("0.0.0.0"),
    APP_PORT: z.coerce.number().int().min(1).max(65535).default(8080),
    APP_URL: optionalUrl,
    DEPLOYMENT_MODE: z.enum(["docker", "native", "mixed", "remote"]).default("docker"),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    FRAPPE_CONNECT_ENCRYPTION_KEY: z
      .string()
      .min(32, "FRAPPE_CONNECT_ENCRYPTION_KEY must be at least 32 characters"),
    SESSION_SECRET: z.string().min(16, "SESSION_SECRET must be at least 16 characters"),
    ERPNEXT_ENABLED: boolish.default(false),
    ERPNEXT_URL: optionalUrl,
    ERPNEXT_SITE: z.string().optional(),
    ERPNEXT_API_KEY: z.string().optional(),
    ERPNEXT_API_SECRET: z.string().optional(),
    ERPNEXT_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
    ERPNEXT_VERIFY_SSL: boolish.default(true),
    N8N_ENABLED: boolish.default(false),
    N8N_URL: optionalUrl,
    N8N_API_KEY: z.string().optional(),
    WAHA_ENABLED: boolish.default(false),
    WAHA_URL: optionalUrl,
    WAHA_API_KEY: z.string().optional(),
    TELEGRAM_ENABLED: boolish.default(false),
    FIREBASE_ENABLED: boolish.default(false),
    SLACK_ENABLED: boolish.default(false),
    DISCORD_ENABLED: boolish.default(false),
    SMTP_ENABLED: boolish.default(false),
    AI_ENABLED: boolish.default(false),
    AI_PROVIDER: z.string().optional(),
    OCR_ENABLED: boolish.default(false),
    OLLAMA_ENABLED: boolish.default(false),
    OLLAMA_BASE_URL: optionalUrl,
    REDIS_URL: optionalUrl,
  })
  .superRefine((env, ctx) => {
    if (env.ERPNEXT_ENABLED && !env.ERPNEXT_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ERPNEXT_URL"],
        message: "ERPNEXT_URL is required when ERPNEXT_ENABLED=true",
      });
    }
    if (env.N8N_ENABLED && !env.N8N_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["N8N_URL"],
        message: "N8N_URL is required when N8N_ENABLED=true",
      });
    }
    if (env.WAHA_ENABLED && !env.WAHA_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["WAHA_URL"],
        message: "WAHA_URL is required when WAHA_ENABLED=true",
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function formatEnvErrors(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "config";
      return `  - ${path}: ${issue.message}`;
    })
    .join("\n");
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = formatEnvErrors(parsed.error);
    throw new Error(`Frappe-Connect cannot start: invalid core configuration.\n${details}`);
  }
  return parsed.data;
}

export function providerFlags(env: AppEnv) {
  return {
    erpnext: env.ERPNEXT_ENABLED,
    n8n: env.N8N_ENABLED,
    waha: env.WAHA_ENABLED,
    telegram: env.TELEGRAM_ENABLED,
    firebase: env.FIREBASE_ENABLED,
    slack: env.SLACK_ENABLED,
    discord: env.DISCORD_ENABLED,
    ai: env.AI_ENABLED,
    ocr: env.OCR_ENABLED,
  } as const;
}
