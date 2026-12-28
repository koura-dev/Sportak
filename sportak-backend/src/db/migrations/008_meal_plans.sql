-- Meal plans: a captain builds a plan of meals and items for one trainee,
-- and the trainee marks meals as eaten or skipped.

CREATE TABLE IF NOT EXISTS meal_plans (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trainee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  notes      TEXT NOT NULL DEFAULT '',
  active     BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meal_plans_trainee_idx ON meal_plans (trainee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS meal_plans_captain_idx ON meal_plans (captain_id, created_at DESC);

CREATE TABLE IF NOT EXISTS meals (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id    UUID NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  time_label TEXT NOT NULL DEFAULT '',
  order_index INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meals_plan_idx ON meals (plan_id, order_index);

CREATE TABLE IF NOT EXISTS meal_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_id     UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  quantity    TEXT NOT NULL DEFAULT '',
  order_index INT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meal_items_meal_idx ON meal_items (meal_id, order_index);

CREATE TABLE IF NOT EXISTS meal_adherence (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id    UUID NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
  meal_id    UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  trainee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day        DATE NOT NULL DEFAULT CURRENT_DATE,
  status     TEXT NOT NULL CHECK (status IN ('done', 'skipped')),
  note       TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (meal_id, day)
);
CREATE INDEX IF NOT EXISTS meal_adherence_trainee_idx ON meal_adherence (trainee_id, day DESC);
