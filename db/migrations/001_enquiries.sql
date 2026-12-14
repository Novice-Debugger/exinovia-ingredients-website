-- Enquiry register (Website Blueprint: Master Enquiry Register) and its audit history.

CREATE SEQUENCE IF NOT EXISTS enquiry_reference_seq;

CREATE TABLE IF NOT EXISTS enquiries (
  id BIGSERIAL PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  submission_id TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  family TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  contact JSONB NOT NULL,
  fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  product JSONB,
  lines JSONB NOT NULL DEFAULT '[]'::jsonb,
  pasted TEXT,
  source_path TEXT,
  ip_hash TEXT,
  team_notification TEXT NOT NULL DEFAULT 'pending',
  customer_acknowledgement TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS enquiries_created_at_idx ON enquiries (created_at DESC);

CREATE INDEX IF NOT EXISTS enquiries_status_idx ON enquiries (status);

CREATE INDEX IF NOT EXISTS enquiries_ip_recent_idx ON enquiries (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS enquiry_events (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries (id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  note TEXT,
  actor TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS enquiry_events_enquiry_idx ON enquiry_events (enquiry_id, created_at);
