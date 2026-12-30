ALTER TABLE courses ADD COLUMN IF NOT EXISTS skill_level text NOT NULL DEFAULT 'Beginner';
ALTER TABLE courses ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'vi';

ALTER TABLE sections ADD COLUMN IF NOT EXISTS grade_scheme text NOT NULL DEFAULT 'CUSTOM';
ALTER TABLE sections ADD COLUMN IF NOT EXISTS grades_locked boolean NOT NULL DEFAULT false;
ALTER TABLE sections ADD COLUMN IF NOT EXISTS grades_locked_at timestamptz;
ALTER TABLE sections ADD COLUMN IF NOT EXISTS grades_locked_by uuid REFERENCES users;

ALTER TABLE assignments ADD COLUMN IF NOT EXISTS anonymous_grading boolean NOT NULL DEFAULT false;
ALTER TABLE assignments ADD COLUMN IF NOT EXISTS group_assignment boolean NOT NULL DEFAULT false;

ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS access_password_hash text;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS random_count integer;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS random_tag text;

ALTER TABLE attendance_sessions ADD COLUMN IF NOT EXISTS qr_secret text;
ALTER TABLE attendance_sessions ADD COLUMN IF NOT EXISTS qr_rotation_seconds integer NOT NULL DEFAULT 30;

ALTER TABLE discussion_posts ADD COLUMN IF NOT EXISTS file_ids jsonb NOT NULL DEFAULT '[]';

CREATE TABLE IF NOT EXISTS user_private_folders(
  owner_id uuid NOT NULL REFERENCES users,
  path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(owner_id, path)
);

CREATE TABLE IF NOT EXISTS study_heartbeats(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users,
  section_id uuid REFERENCES sections,
  seconds integer NOT NULL CHECK(seconds > 0 AND seconds <= 600),
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_study_heartbeats_user ON study_heartbeats(user_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS library_resources(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institutions,
  course_code text NOT NULL DEFAULT '',
  keyword text NOT NULL DEFAULT '',
  title text NOT NULL,
  author text NOT NULL DEFAULT 'Thư viện MITUNI',
  year text NOT NULL DEFAULT '2026',
  type text NOT NULL DEFAULT 'Tài liệu OER',
  summary text NOT NULL DEFAULT '',
  url text NOT NULL DEFAULT 'https://dspace.mit.vn/',
  created_by uuid REFERENCES users,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_library_resources_inst ON library_resources(institution_id, created_at DESC);
