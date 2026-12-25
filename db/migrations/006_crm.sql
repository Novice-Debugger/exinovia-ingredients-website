-- CRM, stage 1: enquiry stages, the products in each enquiry, the suppliers asked for each one and
-- their prices, buyer and supplier follow-ups, and a richer timeline. Internal only.

-- Stages replace the old inbox statuses: registered → sourcing → quoted → won / lost.
ALTER TABLE enquiries ALTER COLUMN status SET DEFAULT 'registered';

UPDATE enquiries SET status = CASE status
  WHEN 'quotation_issued' THEN 'quoted'
  WHEN 'under_discussion' THEN 'quoted'
  WHEN 'converted' THEN 'won'
  WHEN 'closed' THEN 'lost'
  ELSE 'registered' END
WHERE status NOT IN ('registered', 'sourcing', 'quoted', 'won', 'lost');

-- fresh (straight from the buyer) or reference (passed on by another business).
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS enquiry_type TEXT NOT NULL DEFAULT 'fresh';
-- website, email, phone, whatsapp or other.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'website';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS owner_id BIGINT REFERENCES admin_users (id) ON DELETE SET NULL;
-- The business that referred a reference enquiry: {"business": "...", "email": "..."}.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS referrer JSONB;
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS thank_referrer BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS deliver_to TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS needed_by TEXT NOT NULL DEFAULT '';
-- Buyer track steps reached: acknowledged, requirement_confirmed, quote_sent, negotiating, po_received.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS buyer_steps TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS buyer_follow_up_on DATE;
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS buyer_follow_up_reason TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS order_value NUMERIC(14, 2);
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS lost_reason TEXT NOT NULL DEFAULT '';
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;

UPDATE enquiries SET
  deliver_to = coalesce(fields->>'deliveryLocation', ''),
  needed_by = coalesce(fields->>'timeline', ''),
  buyer_steps = CASE WHEN customer_acknowledgement = 'sent' THEN ARRAY['acknowledged'] ELSE '{}'::TEXT[] END
WHERE deliver_to = '' AND needed_by = '' AND buyer_steps = '{}';

CREATE INDEX IF NOT EXISTS enquiries_buyer_follow_up_idx ON enquiries (buyer_follow_up_on)
  WHERE buyer_follow_up_on IS NOT NULL;

-- One row per product asked for. ingredient_key follows supplier_ingredients: the catalogue slug,
-- or "x:" + the normalised name for ingredients that are not in the catalogue.
CREATE TABLE IF NOT EXISTS enquiry_products (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries (id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  ingredient_key TEXT NOT NULL,
  product_slug TEXT,
  name TEXT NOT NULL,
  cas TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  quantity NUMERIC(14, 3),
  unit TEXT NOT NULL DEFAULT 'kg',
  packing TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  -- open, won or lost (set when the buyer's order arrives).
  outcome TEXT NOT NULL DEFAULT 'open',
  lost_reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS enquiry_products_enquiry_idx ON enquiry_products (enquiry_id, position);
CREATE INDEX IF NOT EXISTS enquiry_products_key_idx ON enquiry_products (ingredient_key);

-- Each supplier on an enquiry: matched, asked (RFQ sent), replied, no reply, or removed by the team.
CREATE TABLE IF NOT EXISTS enquiry_suppliers (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries (id) ON DELETE CASCADE,
  supplier_id BIGINT NOT NULL REFERENCES suppliers (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'matched',
  shortlisted BOOLEAN NOT NULL DEFAULT FALSE,
  emails TEXT[] NOT NULL DEFAULT '{}',
  error TEXT NOT NULL DEFAULT '',
  rfq_sent_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  follow_up_on DATE,
  follow_up_reason TEXT NOT NULL DEFAULT '',
  follow_ups INTEGER NOT NULL DEFAULT 0,
  added_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (enquiry_id, supplier_id)
);

CREATE INDEX IF NOT EXISTS enquiry_suppliers_supplier_idx ON enquiry_suppliers (supplier_id);
CREATE INDEX IF NOT EXISTS enquiry_suppliers_follow_up_idx ON enquiry_suppliers (follow_up_on)
  WHERE follow_up_on IS NOT NULL;

-- One supplier × one product: how it matched, whether it was asked, and its price.
-- status: matched, asked, quoted, not_available or no_reply. match: cas, name, category or manual.
CREATE TABLE IF NOT EXISTS enquiry_quotes (
  id BIGSERIAL PRIMARY KEY,
  enquiry_id BIGINT NOT NULL REFERENCES enquiries (id) ON DELETE CASCADE,
  supplier_id BIGINT NOT NULL REFERENCES suppliers (id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES enquiry_products (id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'matched',
  match TEXT NOT NULL DEFAULT 'manual',
  price NUMERIC(14, 2),
  currency TEXT NOT NULL DEFAULT 'INR',
  price_unit TEXT NOT NULL DEFAULT 'kg',
  moq_kg NUMERIC(14, 3),
  lead_days INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  selected BOOLEAN NOT NULL DEFAULT FALSE,
  quoted_at TIMESTAMPTZ,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (supplier_id, product_id)
);

CREATE INDEX IF NOT EXISTS enquiry_quotes_enquiry_idx ON enquiry_quotes (enquiry_id);

-- The timeline: which side an entry belongs to (buyer, supplier or system), the supplier it
-- concerns, and any details (e.g. a call's duration or the products in an RFQ).
ALTER TABLE enquiry_events ADD COLUMN IF NOT EXISTS side TEXT NOT NULL DEFAULT 'buyer';
ALTER TABLE enquiry_events ADD COLUMN IF NOT EXISTS supplier_id BIGINT REFERENCES suppliers (id) ON DELETE SET NULL;
ALTER TABLE enquiry_events ADD COLUMN IF NOT EXISTS meta JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE enquiry_events SET side = 'system' WHERE type IN ('status_change', 'delivery');

-- CRM settings (follow-up defaults and the like), one JSON value per key.
CREATE TABLE IF NOT EXISTS crm_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
