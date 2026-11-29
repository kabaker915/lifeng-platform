CREATE TABLE app.profiles (
  user_id text PRIMARY KEY,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE TABLE app.events (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  kind text NOT NULL,
  ref text NOT NULL,
  xp integer NOT NULL,
  meta jsonb NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (owner_id, kind, ref)
);
CREATE INDEX events_owner_created_idx ON app.events (owner_id, created_at);
CREATE TABLE app.progress (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  item_type text NOT NULL,
  item_id text NOT NULL,
  score integer,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (owner_id, item_type, item_id)
);
CREATE TABLE app.attempts (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  question_id text NOT NULL,
  choice integer NOT NULL,
  correct boolean NOT NULL,
  exam_id text,
  created_at timestamptz NOT NULL
);
CREATE INDEX attempts_owner_created_idx ON app.attempts (owner_id, created_at);
CREATE TABLE app.exams (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  question_ids jsonb NOT NULL,
  answers jsonb,
  started_at timestamptz NOT NULL,
  submitted_at timestamptz,
  score integer,
  total integer
);
CREATE INDEX exams_owner_started_idx ON app.exams (owner_id, started_at);
CREATE TABLE app.mission_state (
  owner_id text PRIMARY KEY,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE TABLE app.reports (
  owner_id text PRIMARY KEY,
  draft jsonb NOT NULL,
  score integer,
  feedback jsonb,
  updated_at timestamptz NOT NULL
);
