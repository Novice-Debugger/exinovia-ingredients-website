-- Several contact people (POCs) per supplier or customer company. One is the main contact, whose
-- name, email and phone are also kept on the company row (as before), so everything that reads
-- them keeps working. Supplier contacts can be copied on every price request; that list is kept in
-- suppliers.extra_emails. Each enquiry stays linked to the person who started it. Internal only.
CREATE TABLE IF NOT EXISTS contacts (
  id BIGSERIAL PRIMARY KEY,
  supplier_id BIGINT REFERENCES suppliers (id) ON DELETE CASCADE,
  customer_id BIGINT REFERENCES customers (id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '',
  designation TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  copy_on_rfq BOOLEAN NOT NULL DEFAULT FALSE,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((supplier_id IS NULL) <> (customer_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS contacts_supplier_email_idx ON contacts (supplier_id, lower(email))
  WHERE supplier_id IS NOT NULL AND email <> '';
CREATE UNIQUE INDEX IF NOT EXISTS contacts_customer_email_idx ON contacts (customer_id, lower(email))
  WHERE customer_id IS NOT NULL AND email <> '';
CREATE INDEX IF NOT EXISTS contacts_email_idx ON contacts (lower(email)) WHERE email <> '';
CREATE INDEX IF NOT EXISTS contacts_supplier_idx ON contacts (supplier_id) WHERE supplier_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS contacts_customer_idx ON contacts (customer_id) WHERE customer_id IS NOT NULL;

-- The person on each side of an enquiry.
ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS customer_contact_id BIGINT REFERENCES contacts (id) ON DELETE SET NULL;
ALTER TABLE enquiry_suppliers ADD COLUMN IF NOT EXISTS contact_id BIGINT REFERENCES contacts (id) ON DELETE SET NULL;

-- Today's contacts become contact rows: the main contact of each supplier and customer, and each
-- supplier "other email" (already copied on price requests, so it stays that way).
INSERT INTO contacts (supplier_id, name, email, phone, is_primary, created_by)
SELECT s.id, s.contact_name, lower(trim(s.email)), s.phone, TRUE, 'setup'
FROM suppliers s
WHERE (s.contact_name <> '' OR s.email <> '' OR s.phone <> '')
  AND NOT EXISTS (SELECT 1 FROM contacts c WHERE c.supplier_id = s.id);

INSERT INTO contacts (supplier_id, email, copy_on_rfq, created_by)
SELECT DISTINCT s.id, lower(trim(e.address)), TRUE, 'setup'
FROM suppliers s
CROSS JOIN LATERAL unnest(string_to_array(regexp_replace(s.extra_emails, '[;\s]+', ',', 'g'), ',')) AS e(address)
WHERE trim(e.address) <> '' AND lower(trim(e.address)) <> lower(trim(s.email))
ON CONFLICT DO NOTHING;

INSERT INTO contacts (customer_id, name, email, phone, is_primary, created_by)
SELECT c.id, c.name, lower(trim(c.email)), c.phone, TRUE, 'setup'
FROM customers c
WHERE (c.name <> '' OR c.email <> '' OR c.phone <> '')
  AND NOT EXISTS (SELECT 1 FROM contacts x WHERE x.customer_id = c.id);

-- Enquiries already linked to a customer: the contact with the enquiry's email, if any.
UPDATE enquiries e SET customer_contact_id = c.id
FROM contacts c
WHERE e.customer_contact_id IS NULL AND e.customer_id IS NOT NULL AND c.customer_id = e.customer_id
  AND c.email <> '' AND lower(coalesce(e.contact->>'email', '')) = c.email;
