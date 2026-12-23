-- Requests for quotation sent to suppliers from the admin (one email per supplier), and the
-- replies and quotes recorded against each. Internal only.

CREATE TABLE IF NOT EXISTS rfqs (
  id BIGSERIAL PRIMARY KEY,
  ref TEXT UNIQUE,
  ingredient_key TEXT NOT NULL,
  product_slug TEXT,
  ingredient_name TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT '',
  quantity TEXT NOT NULL DEFAULT '',
  delivery_to TEXT NOT NULL DEFAULT '',
  needed_by TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS rfqs_created_idx ON rfqs (created_at DESC);

CREATE TABLE IF NOT EXISTS rfq_recipients (
  id BIGSERIAL PRIMARY KEY,
  rfq_id BIGINT NOT NULL REFERENCES rfqs (id) ON DELETE CASCADE,
  supplier_id BIGINT REFERENCES suppliers (id) ON DELETE SET NULL,
  supplier_name TEXT NOT NULL,
  contact_name TEXT NOT NULL DEFAULT '',
  emails TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'queued',
  error TEXT NOT NULL DEFAULT '',
  sent_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  quote_grade TEXT NOT NULL DEFAULT '',
  quote_price NUMERIC(14, 2),
  quote_currency TEXT NOT NULL DEFAULT 'INR',
  quote_unit TEXT NOT NULL DEFAULT 'kg',
  quote_moq_kg NUMERIC(14, 3),
  quote_lead_days INTEGER,
  quote_notes TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (rfq_id, supplier_id)
);

CREATE INDEX IF NOT EXISTS rfq_recipients_rfq_idx ON rfq_recipients (rfq_id);
CREATE INDEX IF NOT EXISTS rfq_recipients_supplier_idx ON rfq_recipients (supplier_id);
