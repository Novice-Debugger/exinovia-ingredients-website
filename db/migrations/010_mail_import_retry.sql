-- Older-mail import that cannot get stuck: each queued message counts its tries, so one that keeps
-- stopping a step (too large, or unreadable) is skipped after a few tries instead of blocking the
-- rest. Internal only.
ALTER TABLE mail_import_queue ADD COLUMN IF NOT EXISTS attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_skipped INTEGER NOT NULL DEFAULT 0;
-- When a step last saved progress, so the background step leaves the work to an open Settings page.
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_step_at TIMESTAMPTZ;
