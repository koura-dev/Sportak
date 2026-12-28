-- Meal plans already existed in the first migration (meal_plans + meals with
-- day_name / meal_type / macros / items). This extends them so a captain can
-- give each meal a time and order, keep ingredients with quantities, and so a
-- trainee can mark meals as eaten or skipped.

ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT '';
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE meals ADD COLUMN IF NOT EXISTS time_label TEXT NOT NULL DEFAULT '';
ALTER TABLE meals ADD COLUMN IF NOT EXISTS order_index INT NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS meals_plan_order_idx ON meals (meal_plan_id, order_index);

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
