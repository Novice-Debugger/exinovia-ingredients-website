-- Each email as its sender formatted it (tables, bold, logos), kept apart from the emails table so
-- lists stay light. An empty html means the email was checked and has plain text only.
CREATE TABLE IF NOT EXISTS email_bodies (
  email_id BIGINT PRIMARY KEY REFERENCES emails (id) ON DELETE CASCADE,
  html TEXT NOT NULL DEFAULT ''
);
