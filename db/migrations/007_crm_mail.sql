-- CRM, stages 2 to 5: customers and referral partners, captured and synced emails, connected
-- Google mailboxes, and quotations. Internal only.

-- ---------- Customers ----------

-- type: buyer or referral_partner (a business that passes enquiries on to us).
CREATE TABLE IF NOT EXISTS customers (
  id BIGSERIAL PRIMARY KEY,
  type TEXT NOT NULL DEFAULT 'buyer',
  name TEXT NOT NULL DEFAULT '',
  organisation TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS customers_email_type_idx ON customers (lower(email), type)
  WHERE email <> '';
CREATE INDEX IF NOT EXISTS customers_type_idx ON customers (type, organisation, name);

ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS customer_id BIGINT REFERENCES customers (id) ON DELETE SET NULL;
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS referrer_id BIGINT REFERENCES customers (id) ON DELETE SET NULL;
-- Set when the order is won and the referrer should be thanked: the draft is waiting to be sent.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS thank_you_email_id BIGINT;
CREATE INDEX IF NOT EXISTS enquiries_customer_idx ON enquiries (customer_id);
CREATE INDEX IF NOT EXISTS enquiries_referrer_idx ON enquiries (referrer_id);

-- Customers from the enquiries already registered: one per email address, newest details first.
INSERT INTO customers (type, name, organisation, email, phone, created_at)
SELECT DISTINCT ON (lower(contact->>'email')) 'buyer', coalesce(contact->>'name', ''),
  coalesce(contact->>'organisation', ''), contact->>'email', coalesce(contact->>'phone', ''), created_at
FROM enquiries
WHERE coalesce(contact->>'email', '') <> ''
ORDER BY lower(contact->>'email'), created_at DESC
ON CONFLICT DO NOTHING;

UPDATE enquiries e SET customer_id = c.id FROM customers c
WHERE e.customer_id IS NULL AND c.type = 'buyer' AND c.email <> ''
  AND lower(c.email) = lower(e.contact->>'email');

INSERT INTO customers (type, organisation, email, created_at)
SELECT DISTINCT ON (lower(referrer->>'email')) 'referral_partner', coalesce(referrer->>'business', ''),
  referrer->>'email', created_at
FROM enquiries
WHERE coalesce(referrer->>'email', '') <> ''
ORDER BY lower(referrer->>'email'), created_at DESC
ON CONFLICT DO NOTHING;

UPDATE enquiries e SET referrer_id = c.id FROM customers c
WHERE e.referrer_id IS NULL AND c.type = 'referral_partner' AND c.email <> ''
  AND lower(c.email) = lower(e.referrer->>'email');

-- ---------- Connected mailboxes (Google Workspace, Gmail API) ----------

-- refresh_token is encrypted with MAIL_TOKEN_KEY (AES-256-GCM). shared: the company mailbox
-- (contact@), used to send requests, acknowledgements and quotations for the whole team.
CREATE TABLE IF NOT EXISTS mail_accounts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES admin_users (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'google',
  refresh_token TEXT NOT NULL,
  access_token TEXT,
  access_expires_at TIMESTAMPTZ,
  shared BOOLEAN NOT NULL DEFAULT FALSE,
  scan BOOLEAN NOT NULL DEFAULT FALSE,
  last_synced_at TIMESTAMPTZ,
  sync_cursor TEXT,
  last_error TEXT NOT NULL DEFAULT '',
  connected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (email)
);

-- ---------- Emails ----------

-- Every email the CRM knows about: synced from a connected mailbox, uploaded (.eml / .msg),
-- pasted, or sent from the CRM. Bodies are stored as plain text only.
--   origin: gmail, upload, paste or crm.  direction: in or out.
--   status: received, draft, sending, sent or failed.
--   category: potential (looks like an enquiry, not registered yet), enquiry (buyer email on an
--     enquiry), supplier (from or to a supplier), customer (from a known customer, not linked yet),
--     unsorted, or ignored (not an enquiry / automated).
CREATE TABLE IF NOT EXISTS emails (
  id BIGSERIAL PRIMARY KEY,
  account_id BIGINT REFERENCES mail_accounts (id) ON DELETE SET NULL,
  mailbox TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL,
  external_id TEXT,
  thread_key TEXT NOT NULL DEFAULT '',
  message_id TEXT NOT NULL DEFAULT '',
  in_reply_to TEXT NOT NULL DEFAULT '',
  direction TEXT NOT NULL DEFAULT 'in',
  status TEXT NOT NULL DEFAULT 'received',
  from_name TEXT NOT NULL DEFAULT '',
  from_email TEXT NOT NULL DEFAULT '',
  to_addrs TEXT[] NOT NULL DEFAULT '{}',
  cc_addrs TEXT[] NOT NULL DEFAULT '{}',
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  sent_at TIMESTAMPTZ,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  category TEXT NOT NULL DEFAULT 'unsorted',
  enquiry_id BIGINT REFERENCES enquiries (id) ON DELETE SET NULL,
  supplier_id BIGINT REFERENCES suppliers (id) ON DELETE SET NULL,
  customer_id BIGINT REFERENCES customers (id) ON DELETE SET NULL,
  -- What the rule-based reader found: products, quantities, CAS numbers, city, prices, forward.
  reading JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Uploaded threads: the messages read from one file share a capture id.
  capture_id TEXT,
  error TEXT NOT NULL DEFAULT '',
  handled_by TEXT NOT NULL DEFAULT '',
  handled_at TIMESTAMPTZ,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (account_id, external_id)
);

CREATE INDEX IF NOT EXISTS emails_category_idx ON emails (category, sent_at DESC);
CREATE INDEX IF NOT EXISTS emails_enquiry_idx ON emails (enquiry_id, sent_at);
CREATE INDEX IF NOT EXISTS emails_supplier_idx ON emails (supplier_id, sent_at);
CREATE INDEX IF NOT EXISTS emails_customer_idx ON emails (customer_id, sent_at);
CREATE INDEX IF NOT EXISTS emails_from_idx ON emails (lower(from_email));
CREATE INDEX IF NOT EXISTS emails_thread_idx ON emails (thread_key);
CREATE INDEX IF NOT EXISTS emails_capture_idx ON emails (capture_id) WHERE capture_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS emails_message_id_idx ON emails (message_id) WHERE message_id <> '';

-- The email an RFQ went out in, so a reply in the same thread is linked to that supplier.
ALTER TABLE enquiry_suppliers ADD COLUMN IF NOT EXISTS email_id BIGINT REFERENCES emails (id) ON DELETE SET NULL;
ALTER TABLE enquiry_suppliers ADD COLUMN IF NOT EXISTS reminded_at TIMESTAMPTZ;
-- The buyer acknowledgement email, if sent from the CRM.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS ack_email_id BIGINT REFERENCES emails (id) ON DELETE SET NULL;

-- ---------- Quotations ----------

-- One number per quotation (EI-QT-0013): products priced later go into a revision of the same
-- number (EI-QT-0013-R1), which replaces the earlier one.
--   status: draft, sent, accepted, revised (replaced by a later revision) or withdrawn.
CREATE SEQUENCE IF NOT EXISTS quotation_number_seq;

CREATE TABLE IF NOT EXISTS quotations (
  id BIGSERIAL PRIMARY KEY,
  number INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft',
  customer JSONB NOT NULL DEFAULT '{}'::jsonb,
  valid_until DATE,
  terms TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  sent_at TIMESTAMPTZ,
  sent_to TEXT[] NOT NULL DEFAULT '{}',
  sent_by TEXT NOT NULL DEFAULT '',
  email_id BIGINT REFERENCES emails (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (number, revision)
);

CREATE INDEX IF NOT EXISTS quotations_enquiry_idx ON quotations (enquiry_id, number, revision);
CREATE INDEX IF NOT EXISTS quotations_status_idx ON quotations (status, created_at DESC);

-- kind: product (from the enquiry) or charge (freight, packing). Cost and supplier are internal and
-- never appear on the customer's copy. price is per unit, in rupees, before GST.
CREATE TABLE IF NOT EXISTS quotation_lines (
  id BIGSERIAL PRIMARY KEY,
  quotation_id BIGINT NOT NULL REFERENCES quotations (id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  kind TEXT NOT NULL DEFAULT 'product',
  product_id BIGINT REFERENCES enquiry_products (id) ON DELETE SET NULL,
  quote_id BIGINT REFERENCES enquiry_quotes (id) ON DELETE SET NULL,
  supplier_id BIGINT REFERENCES suppliers (id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  quantity NUMERIC(14, 3),
  unit TEXT NOT NULL DEFAULT 'kg',
  cost NUMERIC(14, 2),
  cost_currency TEXT NOT NULL DEFAULT 'INR',
  cost_unit TEXT NOT NULL DEFAULT 'kg',
  margin_pct NUMERIC(7, 2),
  price NUMERIC(14, 2),
  gst_pct NUMERIC(5, 2) NOT NULL DEFAULT 18
);

CREATE INDEX IF NOT EXISTS quotation_lines_quotation_idx ON quotation_lines (quotation_id, position);
