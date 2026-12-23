-- The owner account (contact@exinovia.com), created once with a temporary password that must be
-- replaced at first sign-in. Only a scrypt hash of a random 16-character password is stored here.
-- If the account already exists, nothing changes.

INSERT INTO admin_users (email, name, role, password_hash, must_change_password)
VALUES ('contact@exinovia.com', 'Exinovia', 'owner', 'scrypt$16384$8$1$kGnZWC3T+rmTRuhMfTBayw==$wiuqukcUqrFWV625VX7/aqjlVFYjAVvzTsBbAnTA8OMF4wPs8izi4Kwyyw7p6DH6Z4IyiC6IcnZulWRt39Siog==', TRUE)
ON CONFLICT (email) DO NOTHING;

-- Password reset links ("Forgot password?"): one-time, short-lived, stored only as hashes.

CREATE TABLE IF NOT EXISTS admin_password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS admin_password_resets_user_idx ON admin_password_resets (user_id);
