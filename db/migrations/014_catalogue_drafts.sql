-- Website catalogue editing in the CRM. Edits are drafts laid over the published catalogue (the
-- JSON files in content/catalog): one row per changed category or ingredient, NULL data meaning
-- removed. "Make it live on website" writes the result back to those files through GitHub, and the
-- website rebuilds from them. Rows that match the published catalogue are dropped automatically.
CREATE TABLE IF NOT EXISTS catalogue_drafts (
  kind TEXT NOT NULL CHECK (kind IN ('category', 'product', 'order')),
  key TEXT NOT NULL,
  data JSONB,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, key)
);

-- Each "Make it live on website": the commit it made and whether the website build succeeded.
CREATE TABLE IF NOT EXISTS catalogue_publishes (
  id BIGSERIAL PRIMARY KEY,
  commit_sha TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('building', 'live', 'failed')),
  summary TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  published_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ
);
