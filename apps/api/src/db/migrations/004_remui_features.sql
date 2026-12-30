CREATE TABLE IF NOT EXISTS user_course_prefs(
  user_id uuid NOT NULL REFERENCES users,
  section_id uuid NOT NULL REFERENCES sections,
  starred boolean NOT NULL DEFAULT false,
  hidden boolean NOT NULL DEFAULT false,
  last_accessed_at timestamptz,
  PRIMARY KEY(user_id, section_id)
);

CREATE TABLE IF NOT EXISTS recent_activity_views(
  user_id uuid NOT NULL REFERENCES users,
  section_id uuid NOT NULL REFERENCES sections,
  resource_type text NOT NULL,
  resource_id text NOT NULL,
  title text NOT NULL,
  href text NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id, resource_type, resource_id)
);
CREATE INDEX IF NOT EXISTS idx_recent_views_user ON recent_activity_views(user_id, viewed_at DESC);

CREATE TABLE IF NOT EXISTS course_reviews(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES sections,
  user_id uuid NOT NULL REFERENCES users,
  rating integer NOT NULL CHECK(rating >= 1 AND rating <= 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(section_id, user_id)
);

CREATE TABLE IF NOT EXISTS user_preferences(
  user_id uuid PRIMARY KEY REFERENCES users,
  language text NOT NULL DEFAULT 'vi',
  editor_mode text NOT NULL DEFAULT 'rich',
  forum_digest text NOT NULL DEFAULT 'none',
  calendar_start_day text NOT NULL DEFAULT 'monday',
  accessibility_disabled boolean NOT NULL DEFAULT false,
  accessibility_settings jsonb NOT NULL DEFAULT '{}',
  dashboard_layout jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_private_files(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users,
  folder text NOT NULL DEFAULT '/',
  name text NOT NULL,
  mime text NOT NULL,
  size integer NOT NULL,
  storage_key text NOT NULL UNIQUE,
  checksum text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_private_files_owner ON user_private_files(owner_id, created_at DESC);

CREATE TABLE IF NOT EXISTS blog_posts(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users,
  title text NOT NULL,
  content text NOT NULL,
  tags jsonb NOT NULL DEFAULT '[]',
  visibility text NOT NULL DEFAULT 'SITE' CHECK(visibility IN ('PRIVATE','SITE')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_badges(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  issuer text NOT NULL DEFAULT 'MIT University',
  criteria text NOT NULL DEFAULT '',
  awarded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS learning_plans(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('DRAFT','ACTIVE','COMPLETED')),
  due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS library_saved_items(
  user_id uuid NOT NULL REFERENCES users,
  item_key text NOT NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'OER',
  course_code text NOT NULL DEFAULT '',
  url text NOT NULL DEFAULT '',
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(user_id, item_key)
);

CREATE TABLE IF NOT EXISTS calendar_subscriptions(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users,
  name text NOT NULL,
  url text NOT NULL,
  event_type text NOT NULL DEFAULT 'USER',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS scope text NOT NULL DEFAULT 'COURSE';
ALTER TABLE calendar_events ADD COLUMN IF NOT EXISTS repeat_group_id uuid;
