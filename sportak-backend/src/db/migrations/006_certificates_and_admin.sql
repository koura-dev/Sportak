-- Certificates become uploadable and go through review; admins review them.
-- 1. An admin role, so the review endpoints can be restricted.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('trainee', 'captain', 'admin'));

-- 2. Certificates carry their file and a review state.
ALTER TABLE captain_certificates
  ADD COLUMN IF NOT EXISTS status      TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS review_note TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS file_data   BYTEA,
  ADD COLUMN IF NOT EXISTS file_mime   TEXT,
  ADD COLUMN IF NOT EXISTS file_name   TEXT;

ALTER TABLE captain_certificates DROP CONSTRAINT IF EXISTS captain_certificates_status_check;
ALTER TABLE captain_certificates
  ADD CONSTRAINT captain_certificates_status_check CHECK (status IN ('pending', 'approved', 'rejected'));

-- Everything that existed before uploads were possible was already accepted.
UPDATE captain_certificates SET status = 'approved' WHERE status = 'pending' AND file_data IS NULL;

CREATE INDEX IF NOT EXISTS captain_certificates_status_idx ON captain_certificates (status);
