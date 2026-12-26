-- CRM design v5: the Quotes Received stage, deleted (hidden) enquiries, flagged and unread emails,
-- and the Gmail permissions each mailbox has granted. Internal only.

-- Quotes Received sits between Sourcing and Quoted to buyer: the enquiry moves there by itself when
-- the first supplier price is recorded. Enquiries in Sourcing that already have a price move now.
INSERT INTO enquiry_events (enquiry_id, type, side, from_status, to_status, note, actor, meta)
SELECT e.id, 'status_change', 'system', 'sourcing', 'quotes_in', 'Supplier prices already in', 'System',
  '{"automatic": true}'::jsonb
FROM enquiries e
WHERE e.status = 'sourcing'
  AND EXISTS (SELECT 1 FROM enquiry_quotes q WHERE q.enquiry_id = e.id AND q.status = 'quoted');

UPDATE enquiries e SET status = 'quotes_in'
WHERE e.status = 'sourcing'
  AND EXISTS (SELECT 1 FROM enquiry_quotes q WHERE q.enquiry_id = e.id AND q.status = 'quoted');

-- Deleting an enquiry hides it: it moves to the Deleted tab and can be restored.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS deleted_by TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS enquiries_deleted_idx ON enquiries (deleted_at) WHERE deleted_at IS NOT NULL;

-- Flag and Mark unread, kept in step with Gmail (STARRED and UNREAD) when the mailbox allows it.
ALTER TABLE emails ADD COLUMN IF NOT EXISTS flagged BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE emails ADD COLUMN IF NOT EXISTS unread BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS emails_flagged_idx ON emails (flagged) WHERE flagged;

-- The permissions Google granted at sign-in (space separated). Without gmail.modify, Flag and Mark
-- unread change the CRM only, and Settings offers a reconnect.
ALTER TABLE mail_accounts ADD COLUMN IF NOT EXISTS scopes TEXT NOT NULL DEFAULT '';
