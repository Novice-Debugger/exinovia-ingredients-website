-- Marking a conversation as with a buyer, a supplier or a manufacturer. The mark is on every email
-- of the conversation, and remembered for the other side's address so later emails are marked as
-- they arrive. Internal only.
ALTER TABLE emails ADD COLUMN IF NOT EXISTS party TEXT;
CREATE TABLE IF NOT EXISTS mail_parties (
  address TEXT PRIMARY KEY,
  party TEXT NOT NULL,
  set_by TEXT NOT NULL DEFAULT '',
  set_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emails_direction_idx ON emails (direction, sent_at DESC);
