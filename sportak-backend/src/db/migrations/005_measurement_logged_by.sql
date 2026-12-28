-- Measurements can be logged by the trainee or by their captain.
-- logged_by records who actually wrote the entry; trainee_id stays the subject.
ALTER TABLE measurements
  ADD COLUMN IF NOT EXISTS logged_by uuid REFERENCES users(id) ON DELETE SET NULL;

-- Everything recorded before this column existed was logged by the trainee.
UPDATE measurements SET logged_by = trainee_id WHERE logged_by IS NULL;

CREATE INDEX IF NOT EXISTS measurements_logged_by_idx ON measurements (logged_by);
