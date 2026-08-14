-- Frappe-Connect foundation schema (Phase 1)
-- Drizzle journal: 0000_foundation

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL,
  "name" text NOT NULL,
  "password_hash" text,
  "role" text DEFAULT 'admin' NOT NULL,
  "disabled" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_unique" ON "users" ("email");

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "token_hash" text NOT NULL,
  "expires_at" timestamptz NOT NULL,
  "ip" text,
  "user_agent" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "sessions_token_hash_unique" ON "sessions" ("token_hash");
CREATE INDEX IF NOT EXISTS "sessions_user_id_idx" ON "sessions" ("user_id");

CREATE TABLE IF NOT EXISTS "settings" (
  "key" text PRIMARY KEY NOT NULL,
  "value" jsonb NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "integration_settings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "provider" text NOT NULL,
  "enabled" boolean DEFAULT false NOT NULL,
  "config" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "status" text DEFAULT 'disabled' NOT NULL,
  "last_success_at" timestamptz,
  "last_error" text,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "integration_settings_provider_unique" ON "integration_settings" ("provider");

CREATE TABLE IF NOT EXISTS "encrypted_secrets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "provider" text NOT NULL,
  "name" text NOT NULL,
  "ciphertext" text NOT NULL,
  "key_version" integer DEFAULT 1 NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "encrypted_secrets_provider_name_unique" ON "encrypted_secrets" ("provider", "name");

CREATE TABLE IF NOT EXISTS "health_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "component" text NOT NULL,
  "status" text NOT NULL,
  "detail" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "health_events_component_idx" ON "health_events" ("component");

CREATE TABLE IF NOT EXISTS "audit_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "actor_user_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "action" text NOT NULL,
  "resource" text,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "ip" text,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "audit_events_action_idx" ON "audit_events" ("action");

CREATE TABLE IF NOT EXISTS "jobs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "type" text NOT NULL,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "status" text DEFAULT 'queued' NOT NULL,
  "priority" integer DEFAULT 0 NOT NULL,
  "run_at" timestamptz DEFAULT now() NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "max_attempts" integer DEFAULT 8 NOT NULL,
  "last_error" text,
  "idempotency_key" text,
  "processed_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "jobs_status_run_at_idx" ON "jobs" ("status", "run_at");
CREATE UNIQUE INDEX IF NOT EXISTS "jobs_idempotency_key_unique" ON "jobs" ("idempotency_key");

INSERT INTO "settings" ("key", "value")
VALUES
  ('schema_version', '1'::jsonb),
  ('deployment_mode', '"docker"'::jsonb)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "integration_settings" ("provider", "enabled", "status", "config")
VALUES
  ('erpnext', false, 'disabled', '{}'::jsonb),
  ('n8n', false, 'disabled', '{}'::jsonb),
  ('waha', false, 'disabled', '{}'::jsonb),
  ('telegram', false, 'disabled', '{}'::jsonb),
  ('firebase', false, 'disabled', '{}'::jsonb),
  ('slack', false, 'disabled', '{}'::jsonb),
  ('discord', false, 'disabled', '{}'::jsonb),
  ('ai', false, 'disabled', '{}'::jsonb),
  ('ocr', false, 'disabled', '{}'::jsonb)
ON CONFLICT ("provider") DO NOTHING;
