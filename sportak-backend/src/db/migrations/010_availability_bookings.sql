-- Captain availability and real bookings on top of the existing sessions table.

CREATE TABLE IF NOT EXISTS captain_availability (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  captain_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday    SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_time TIME NOT NULL,
  end_time   TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_time > start_time)
);
CREATE INDEX IF NOT EXISTS captain_availability_captain_idx ON captain_availability (captain_id, weekday);

-- A session now starts as a request the captain confirms.
ALTER TABLE sessions DROP CONSTRAINT IF EXISTS sessions_status_check;
ALTER TABLE sessions
  ADD CONSTRAINT sessions_status_check CHECK (status IN ('pending', 'confirmed', 'scheduled', 'completed', 'cancelled', 'no_show'));

-- Backstop against double booking: one live session per captain at a given instant.
CREATE UNIQUE INDEX IF NOT EXISTS sessions_captain_slot_idx
  ON sessions (captain_id, scheduled_at)
  WHERE status IN ('pending', 'confirmed', 'scheduled');

CREATE INDEX IF NOT EXISTS sessions_trainee_time_idx ON sessions (trainee_id, scheduled_at);
