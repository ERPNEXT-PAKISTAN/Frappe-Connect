-- Phase 2: extra integration rows and setup flags.
-- Does not enable any optional provider.

INSERT INTO "settings" ("key", "value")
VALUES
  ('setup_completed', 'false'::jsonb),
  ('wizard_completed', 'false'::jsonb)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "integration_settings" ("provider", "enabled", "status", "config")
VALUES
  ('webjs', false, 'disabled', '{}'::jsonb),
  ('meta', false, 'disabled', '{}'::jsonb),
  ('email', false, 'disabled', '{}'::jsonb),
  ('webhooks', false, 'disabled', '{}'::jsonb)
ON CONFLICT ("provider") DO NOTHING;
