-- Supplier and manufacturer database (admin only): who offers which ingredients, on what terms.
-- Internal data; nothing here is shown on the public website.

CREATE TABLE IF NOT EXISTS suppliers (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'manufacturer',
  status TEXT NOT NULL DEFAULT 'active',
  contact_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  extra_emails TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'India',
  certifications TEXT[] NOT NULL DEFAULT '{}',
  rating SMALLINT,
  payment_terms TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS suppliers_name_idx ON suppliers (lower(name));

CREATE INDEX IF NOT EXISTS suppliers_email_idx ON suppliers (lower(email));

-- One row per ingredient (and grade) a supplier offers. ingredient_key is the catalogue slug, or
-- "x:" + the lower-case name for ingredients that are not in the catalogue.
CREATE TABLE IF NOT EXISTS supplier_ingredients (
  id BIGSERIAL PRIMARY KEY,
  supplier_id BIGINT NOT NULL REFERENCES suppliers (id) ON DELETE CASCADE,
  ingredient_key TEXT NOT NULL,
  product_slug TEXT,
  ingredient_name TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT '',
  price NUMERIC(14, 2),
  currency TEXT NOT NULL DEFAULT 'INR',
  price_unit TEXT NOT NULL DEFAULT 'kg',
  moq_kg NUMERIC(14, 3),
  lead_time_days INTEGER,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (supplier_id, ingredient_key, grade)
);

CREATE INDEX IF NOT EXISTS supplier_ingredients_key_idx ON supplier_ingredients (ingredient_key);

CREATE INDEX IF NOT EXISTS supplier_ingredients_name_idx ON supplier_ingredients (lower(ingredient_name));

-- A checked spreadsheet waiting for "Import now" (kept for a day).
CREATE TABLE IF NOT EXISTS supplier_imports (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  created_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  applied_at TIMESTAMPTZ
);
