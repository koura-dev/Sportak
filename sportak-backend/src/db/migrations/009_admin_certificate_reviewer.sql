-- Certificate reviews are done by staff, whose ids live in admin_users, not users.
-- captain_certificates.reviewed_by keeps its foreign key to users (the app-side
-- reviewer path), so the dashboard records itself in its own column.
ALTER TABLE captain_certificates ADD COLUMN IF NOT EXISTS admin_reviewed_by UUID;
