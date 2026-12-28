-- Sportak admin platform: staff accounts with real roles and permissions,
-- an audit log for every change, and the catalog/settings/complaint tables the
-- dashboard manages. Additive only: nothing existing is dropped or rewritten.

-- ---------------------------------------------------------------- staff roles
CREATE TABLE IF NOT EXISTS admin_roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key         TEXT NOT NULL UNIQUE,
  name_ar     TEXT NOT NULL,
  name_en     TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  permissions TEXT[] NOT NULL DEFAULT '{}',
  is_system   BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role_id       UUID NOT NULL REFERENCES admin_roles(id) ON DELETE RESTRICT,
  active        BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS admin_users_email_key ON admin_users (lower(email));

-- ---------------------------------------------------------------- audit trail
CREATE TABLE IF NOT EXISTS admin_audit_log (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id   UUID,
  admin_name TEXT NOT NULL DEFAULT '',
  admin_role TEXT NOT NULL DEFAULT '',
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL DEFAULT '',
  entity_id  TEXT NOT NULL DEFAULT '',
  summary    TEXT NOT NULL DEFAULT '',
  details    JSONB,
  ip         TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_created_idx ON admin_audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_entity_idx ON admin_audit_log (entity, entity_id);

-- ------------------------------------------------------------ platform settings
CREATE TABLE IF NOT EXISTS platform_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------------- catalogue
CREATE TABLE IF NOT EXISTS sports (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar    TEXT NOT NULL,
  name_en    TEXT NOT NULL,
  icon       TEXT NOT NULL DEFAULT '',
  active     BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS sports_name_ar_key ON sports (name_ar);

CREATE TABLE IF NOT EXISTS specialisations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id   UUID NOT NULL REFERENCES sports(id) ON DELETE CASCADE,
  name_ar    TEXT NOT NULL,
  name_en    TEXT NOT NULL,
  active     BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS specialisations_sport_idx ON specialisations (sport_id);

-- ------------------------------------------------------------------ content pages
CREATE TABLE IF NOT EXISTS content_pages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug       TEXT NOT NULL UNIQUE,
  title_ar   TEXT NOT NULL DEFAULT '',
  title_en   TEXT NOT NULL DEFAULT '',
  body_ar    TEXT NOT NULL DEFAULT '',
  body_en    TEXT NOT NULL DEFAULT '',
  published  BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -------------------------------------------- complaints (support tickets)
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS resolution TEXT NOT NULL DEFAULT '';
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS admin_reply TEXT NOT NULL DEFAULT '';
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS assigned_to UUID;
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS handled_by UUID;
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS handled_at TIMESTAMPTZ;
ALTER TABLE issue_reports DROP CONSTRAINT IF EXISTS issue_reports_status_check;
ALTER TABLE issue_reports ADD CONSTRAINT issue_reports_status_check
  CHECK (status IN ('open', 'in_progress', 'closed', 'rejected'));
ALTER TABLE issue_reports DROP CONSTRAINT IF EXISTS issue_reports_priority_check;
ALTER TABLE issue_reports ADD CONSTRAINT issue_reports_priority_check
  CHECK (priority IN ('low', 'normal', 'high', 'urgent'));

-- ------------------------------------------- content reports (abuse moderation)
CREATE TABLE IF NOT EXISTS content_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES users(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('captain', 'trainee', 'review', 'message', 'conversation')),
  target_id   UUID,
  reason      TEXT NOT NULL,
  details     TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  resolution  TEXT NOT NULL DEFAULT '',
  handled_by  UUID,
  handled_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS content_reports_status_idx ON content_reports (status, created_at DESC);

-- ------------------------------------------------------- captain verification
ALTER TABLE captain_profiles ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'unsubmitted';
ALTER TABLE captain_profiles ADD COLUMN IF NOT EXISTS verification_note TEXT NOT NULL DEFAULT '';
ALTER TABLE captain_profiles ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
ALTER TABLE captain_profiles ADD COLUMN IF NOT EXISTS verified_by UUID;
ALTER TABLE captain_profiles ADD COLUMN IF NOT EXISTS cover_url TEXT;
ALTER TABLE captain_profiles DROP CONSTRAINT IF EXISTS captain_profiles_verification_check;
ALTER TABLE captain_profiles ADD CONSTRAINT captain_profiles_verification_check
  CHECK (verification_status IN ('unsubmitted', 'pending', 'approved', 'rejected'));

-- Captains that were already marked verified keep that state.
UPDATE captain_profiles cp SET verification_status = 'approved', verified_at = now()
  FROM users u WHERE u.id = cp.user_id AND u.verified = true AND cp.verification_status = 'unsubmitted';

-- ------------------------------------------------------------- review moderation
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS hidden_reason TEXT NOT NULL DEFAULT '';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS moderated_by UUID;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMPTZ;
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_status_check;
ALTER TABLE reviews ADD CONSTRAINT reviews_status_check CHECK (status IN ('published', 'hidden', 'pending'));

-- --------------------------------------------------------- payment review cycle
ALTER TABLE payments ADD COLUMN IF NOT EXISTS reviewed_by UUID;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS review_note TEXT NOT NULL DEFAULT '';
ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE payments ADD CONSTRAINT payments_status_check
  CHECK (status IN ('pending', 'under_review', 'verified', 'rejected', 'cancelled'));

-- ------------------------------------------------------------ account suspension
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspension_reason TEXT NOT NULL DEFAULT '';

-- --------------------------------------------------- captain availability slots
CREATE TABLE IF NOT EXISTS captain_availability (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday    INT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time   TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT captain_availability_order CHECK (end_time > start_time),
  CONSTRAINT captain_availability_unique UNIQUE (captain_id, weekday, start_time)
);

-- ------------------------------------------------------------- push device tokens
CREATE TABLE IF NOT EXISTS device_tokens (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token        TEXT NOT NULL UNIQUE,
  platform     TEXT NOT NULL DEFAULT 'android',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS device_tokens_user_idx ON device_tokens (user_id);

-- ---------------------------------------------- no double booking for a captain
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS btree_gist;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'btree_gist unavailable: %', SQLERRM;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sessions_no_overlap') THEN
    ALTER TABLE sessions ADD CONSTRAINT sessions_no_overlap
      EXCLUDE USING gist (
        captain_id WITH =,
        tstzrange(scheduled_at, scheduled_at + make_interval(mins => duration_minutes)) WITH &&
      ) WHERE (status IN ('scheduled', 'confirmed', 'completed'));
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'sessions_no_overlap not created: %', SQLERRM;
END $$;

-- ------------------------------------------------------------------- seed data
INSERT INTO admin_roles (key, name_ar, name_en, description, permissions, is_system) VALUES
  ('owner',    'المالك',   'Owner',      'كل الصلاحيات بدون استثناء', ARRAY['*'], true),
  ('admin',    'مدير',     'Admin',      'إدارة كل الأقسام ما عدا الموظفين والإعدادات الحساسة',
     ARRAY['dashboard.view','trainees.view','trainees.manage','captains.view','captains.manage','captains.verify',
           'catalog.manage','plans.view','plans.manage','subscriptions.view','subscriptions.manage',
           'payments.view','payments.review','bookings.view','bookings.manage','mealplans.view','mealplans.manage',
           'complaints.view','complaints.manage','reports.view','reports.manage','reviews.view','reviews.moderate',
           'notifications.send','content.manage','stats.view','audit.view'], true),
  ('support',  'دعم فني',  'Support',    'المتدربين والكباتن والشكاوى والرد على المستخدمين',
     ARRAY['dashboard.view','trainees.view','captains.view','subscriptions.view','bookings.view',
           'complaints.view','complaints.manage','reports.view','reviews.view','notifications.send'], true),
  ('finance',  'مالية',    'Finance',    'مراجعة المدفوعات والاشتراكات والتقارير المالية',
     ARRAY['dashboard.view','subscriptions.view','subscriptions.manage','payments.view','payments.review','stats.view'], true),
  ('moderator','مراقبة',   'Moderator',  'مراجعة التقييمات والبلاغات والمحتوى',
     ARRAY['dashboard.view','reviews.view','reviews.moderate','reports.view','reports.manage','content.manage','captains.view'], true)
ON CONFLICT (key) DO NOTHING;

INSERT INTO sports (name_ar, name_en, icon, sort_order) VALUES
  ('فتنس', 'Fitness', '💪', 1),
  ('كمال أجسام', 'Bodybuilding', '🏋️', 2),
  ('كارديو', 'Cardio', '🏃', 3),
  ('كروس فيت', 'CrossFit', '🤸', 4),
  ('يوجا', 'Yoga', '🧘', 5),
  ('بيلاتس', 'Pilates', '🤍', 6),
  ('بوكس', 'Boxing', '🥊', 7),
  ('كرة قدم', 'Football', '⚽', 8),
  ('سباحة', 'Swimming', '🏊', 9),
  ('تايكوندو', 'Taekwondo', '🥋', 10)
ON CONFLICT (name_ar) DO NOTHING;

INSERT INTO specialisations (sport_id, name_ar, name_en, sort_order)
SELECT s.id, v.ar, v.en, v.ord FROM sports s
JOIN (VALUES
  ('فتنس', 'تنشيف وحرق دهون', 'Fat loss', 1),
  ('فتنس', 'بناء عضل', 'Muscle building', 2),
  ('فتنس', 'تأهيل وإصابات', 'Rehab', 3),
  ('كمال أجسام', 'تحضير بطولات', 'Competition prep', 1),
  ('يوجا', 'يوجا علاجية', 'Therapeutic yoga', 1),
  ('بوكس', 'بوكس للمبتدئين', 'Boxing basics', 1)
) AS v(sport, ar, en, ord) ON v.sport = s.name_ar
ON CONFLICT DO NOTHING;

INSERT INTO platform_settings (key, value) VALUES
  ('platform', '{"nameAr":"سبورتاك","nameEn":"Sportak","supportEmail":"","supportPhone":"","maintenance":false,"commissionPercent":0}'::jsonb),
  ('payments', '{"vodafoneCash":"","orangeCash":"","etisalatCash":"","instapay":"","reviewSlaHours":24}'::jsonb),
  ('notifications', '{"pushEnabled":false,"emailEnabled":true}'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO content_pages (slug, title_ar, title_en, published) VALUES
  ('about',   'عن سبورتاك', 'About Sportak', true),
  ('privacy', 'سياسة الخصوصية', 'Privacy policy', true),
  ('terms',   'شروط الاستخدام', 'Terms of use', true),
  ('refund',  'سياسة الاسترجاع', 'Refund policy', true),
  ('faq',     'أسئلة شائعة', 'FAQ', true)
ON CONFLICT (slug) DO NOTHING;
