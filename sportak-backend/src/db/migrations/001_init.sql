-- Sportak backend — initial schema
-- Users are one table with a role; captain-only data lives in captain_profiles.

-- ---------------------------------------------------------------- users
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role          TEXT NOT NULL CHECK (role IN ('trainee', 'captain')),
  name          TEXT NOT NULL,
  phone         TEXT,
  email         TEXT,
  password_hash TEXT NOT NULL,
  avatar_url    TEXT,
  sport         TEXT,
  city          TEXT,
  level         TEXT,
  goal          TEXT,
  age           INT CHECK (age IS NULL OR (age >= 10 AND age <= 100)),
  verified      BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT users_need_contact CHECK (phone IS NOT NULL OR email IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS users_phone_key ON users (phone) WHERE phone IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users (lower(email)) WHERE email IS NOT NULL;

-- ------------------------------------------------------- refresh tokens
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS refresh_tokens_user_idx ON refresh_tokens (user_id);

-- ---------------------------------------------------- captain profiles
CREATE TABLE IF NOT EXISTS captain_profiles (
  user_id          UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  title            TEXT NOT NULL DEFAULT 'مدرب شخصي',
  bio              TEXT NOT NULL DEFAULT '',
  category         TEXT NOT NULL DEFAULT 'فتنس',
  tags             TEXT[] NOT NULL DEFAULT '{}',
  experience_years INT NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  achievements     TEXT NOT NULL DEFAULT '',
  rating           NUMERIC(3,2) NOT NULL DEFAULT 0,
  reviews_count    INT NOT NULL DEFAULT 0,
  trainees_count   INT NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS captain_profiles_category_idx ON captain_profiles (category);
CREATE INDEX IF NOT EXISTS captain_profiles_rating_idx ON captain_profiles (rating DESC);

CREATE TABLE IF NOT EXISTS captain_certificates (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  file_url   TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS captain_certificates_captain_idx ON captain_certificates (captain_id);

CREATE TABLE IF NOT EXISTS captain_results (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  duration   TEXT NOT NULL DEFAULT '',
  image_url  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS captain_results_captain_idx ON captain_results (captain_id);

-- ------------------------------------------------------- packages/plans
CREATE TABLE IF NOT EXISTS plans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  period      TEXT NOT NULL DEFAULT 'شهر واحد',
  popular     BOOLEAN NOT NULL DEFAULT false,
  discount    TEXT,
  features    TEXT[] NOT NULL DEFAULT '{}',
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plans_captain_idx ON plans (captain_id);
CREATE INDEX IF NOT EXISTS plans_active_price_idx ON plans (active, price);

-- -------------------------------------------------------- subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainee_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  captain_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id        UUID NOT NULL REFERENCES plans(id) ON DELETE RESTRICT,
  status         TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending', 'active', 'expired', 'cancelled', 'rejected')),
  price          NUMERIC(10,2) NOT NULL,
  period         TEXT NOT NULL DEFAULT '',
  start_date     TIMESTAMPTZ,
  end_date       TIMESTAMPTZ,
  payment_method TEXT CHECK (payment_method IN ('vodafone_cash', 'instapay', 'cash', 'other')),
  receipt_url    TEXT,
  note           TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subscriptions_trainee_idx ON subscriptions (trainee_id);
CREATE INDEX IF NOT EXISTS subscriptions_captain_idx ON subscriptions (captain_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON subscriptions (captain_id, status);

CREATE TABLE IF NOT EXISTS payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
  trainee_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  captain_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount          NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
  method          TEXT NOT NULL CHECK (method IN ('vodafone_cash', 'instapay', 'cash', 'other')),
  account_number  TEXT NOT NULL DEFAULT '',
  receipt_url     TEXT,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'verified', 'rejected')),
  verified_at     TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_subscription_idx ON payments (subscription_id);
CREATE INDEX IF NOT EXISTS payments_captain_idx ON payments (captain_id, status);

-- ------------------------------------------------- sessions (bookings)
CREATE TABLE IF NOT EXISTS sessions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            TEXT NOT NULL DEFAULT 'جلسة تدريب',
  scheduled_at     TIMESTAMPTZ NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 10 AND 480),
  status           TEXT NOT NULL DEFAULT 'scheduled'
                   CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
  notes            TEXT NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_captain_time_idx ON sessions (captain_id, scheduled_at);
CREATE INDEX IF NOT EXISTS sessions_trainee_time_idx ON sessions (trainee_id, scheduled_at);

-- --------------------------------------------------- programs/workouts
CREATE TABLE IF NOT EXISTS programs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_id  UUID REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_template BOOLEAN NOT NULL DEFAULT false,
  active      BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS programs_captain_idx ON programs (captain_id);
CREATE INDEX IF NOT EXISTS programs_trainee_idx ON programs (trainee_id);

CREATE TABLE IF NOT EXISTS workout_days (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id    UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  day_key       TEXT NOT NULL,
  name          TEXT NOT NULL,
  workout_title TEXT NOT NULL DEFAULT '',
  day_order     INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (program_id, day_key)
);

CREATE TABLE IF NOT EXISTS exercises (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  muscle_group  TEXT,
  equipment     TEXT,
  difficulty    TEXT,
  description   TEXT,
  video_url     TEXT,
  created_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS exercises_muscle_idx ON exercises (muscle_group);

CREATE TABLE IF NOT EXISTS program_exercises (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_day_id UUID NOT NULL REFERENCES workout_days(id) ON DELETE CASCADE,
  exercise_id   UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  sets          TEXT NOT NULL DEFAULT '3',
  reps          INT NOT NULL DEFAULT 12,
  rest_seconds  INT NOT NULL DEFAULT 60,
  completed     BOOLEAN NOT NULL DEFAULT false,
  order_index   INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS program_exercises_day_idx ON program_exercises (workout_day_id, order_index);

-- ---------------------------------------------------------- meal plans
CREATE TABLE IF NOT EXISTS meal_plans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meal_plans_trainee_idx ON meal_plans (trainee_id);

CREATE TABLE IF NOT EXISTS meals (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_plan_id UUID NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
  day_name     TEXT NOT NULL,
  meal_type    TEXT NOT NULL,
  title        TEXT NOT NULL,
  calories     INT NOT NULL DEFAULT 0,
  protein      INT NOT NULL DEFAULT 0,
  carbs        INT NOT NULL DEFAULT 0,
  fats         INT NOT NULL DEFAULT 0,
  items        TEXT[] NOT NULL DEFAULT '{}',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meals_plan_idx ON meals (meal_plan_id);

-- ------------------------------------------- progress (measurements)
CREATE TABLE IF NOT EXISTS measurements (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weight     NUMERIC(5,2),
  height     NUMERIC(5,2),
  body_fat   NUMERIC(4,2),
  chest      NUMERIC(5,2),
  waist      NUMERIC(5,2),
  arms       NUMERIC(5,2),
  thighs     NUMERIC(5,2),
  notes      TEXT NOT NULL DEFAULT '',
  logged_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS measurements_trainee_idx ON measurements (trainee_id, logged_at DESC);

-- -------------------------------------------------------------- reviews
CREATE TABLE IF NOT EXISTS reviews (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  rating          INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment         TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (captain_id, trainee_id)
);
CREATE INDEX IF NOT EXISTS reviews_captain_idx ON reviews (captain_id, created_at DESC);

-- ---------------------------------------------------------------- chat
CREATE TABLE IF NOT EXISTS conversations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_message    TEXT NOT NULL DEFAULT '',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT conversations_ordered CHECK (user_a < user_b),
  CONSTRAINT conversations_unique UNIQUE (user_a, user_b)
);
CREATE INDEX IF NOT EXISTS conversations_user_a_idx ON conversations (user_a);
CREATE INDEX IF NOT EXISTS conversations_user_b_idx ON conversations (user_b);

CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text            TEXT NOT NULL CHECK (length(text) BETWEEN 1 AND 4000),
  read_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages (conversation_id, created_at DESC);

-- ------------------------------------------------ favorites / misc
CREATE TABLE IF NOT EXISTS favorites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  captain_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (trainee_id, captain_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL DEFAULT '',
  type       TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'message', 'subscription', 'session', 'review')),
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS issue_reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category    TEXT NOT NULL,
  subject     TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  images      TEXT[] NOT NULL DEFAULT '{}',
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'closed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- --------------------------------------------------- updated_at + stats
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'captain_profiles', 'plans', 'subscriptions', 'sessions',
    'programs', 'meal_plans', 'reviews'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %I', t || '_set_updated_at', t);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      t || '_set_updated_at', t
    );
  END LOOP;
END $$;

-- Keep captain_profiles.rating / reviews_count in step with reviews.
CREATE OR REPLACE FUNCTION refresh_captain_rating() RETURNS TRIGGER AS $$
DECLARE target UUID;
BEGIN
  target := COALESCE(NEW.captain_id, OLD.captain_id);
  UPDATE captain_profiles cp
     SET rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews WHERE captain_id = target), 0),
         reviews_count = (SELECT COUNT(*) FROM reviews WHERE captain_id = target)
   WHERE cp.user_id = target;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS reviews_refresh_rating ON reviews;
CREATE TRIGGER reviews_refresh_rating
AFTER INSERT OR UPDATE OR DELETE ON reviews
FOR EACH ROW EXECUTE FUNCTION refresh_captain_rating();

-- Keep captain_profiles.trainees_count in step with active subscriptions.
CREATE OR REPLACE FUNCTION refresh_captain_trainees() RETURNS TRIGGER AS $$
DECLARE target UUID;
BEGIN
  target := COALESCE(NEW.captain_id, OLD.captain_id);
  UPDATE captain_profiles cp
     SET trainees_count = (
           SELECT COUNT(DISTINCT trainee_id) FROM subscriptions
            WHERE captain_id = target AND status = 'active'
         )
   WHERE cp.user_id = target;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS subscriptions_refresh_trainees ON subscriptions;
CREATE TRIGGER subscriptions_refresh_trainees
AFTER INSERT OR UPDATE OF status OR DELETE ON subscriptions
FOR EACH ROW EXECUTE FUNCTION refresh_captain_trainees();
