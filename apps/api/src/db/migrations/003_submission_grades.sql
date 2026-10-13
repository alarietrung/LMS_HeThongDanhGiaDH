ALTER TABLE submissions ADD COLUMN score numeric;
ALTER TABLE submissions ADD COLUMN feedback text NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN rubric_scores jsonb NOT NULL DEFAULT '{}';
ALTER TABLE submissions ADD COLUMN graded_by uuid REFERENCES users;
ALTER TABLE submissions ADD COLUMN graded_at timestamptz;
