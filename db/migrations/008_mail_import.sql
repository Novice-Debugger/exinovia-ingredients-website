-- Bringing in older mail from a chosen date: one import per mailbox, done in small steps.
-- import_state: none, listing (collecting message ids from Gmail), importing (reading them, oldest
-- first), done, or stopped.
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_from TEXT;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_until TIMESTAMPTZ;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_sent BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_page TEXT;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_state TEXT NOT NULL DEFAULT 'none';
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_total INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_done INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_stored INTEGER NOT NULL DEFAULT 0;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_lock TIMESTAMPTZ;
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_error TEXT NOT NULL DEFAULT '';
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS import_finished_at TIMESTAMPTZ;

-- Message ids waiting to be read. Gmail lists newest first, so the highest seq is the oldest.
CREATE TABLE IF NOT EXISTS mail_import_queue (
  account_id BIGINT NOT NULL REFERENCES mail_accounts (id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  external_id TEXT NOT NULL,
  thread_id TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (account_id, external_id)
);

CREATE INDEX IF NOT EXISTS mail_import_queue_order ON mail_import_queue (account_id, seq DESC);
