CREATE SCHEMA IF NOT EXISTS sf_launch;
REVOKE ALL ON SCHEMA sf_launch FROM PUBLIC;

CREATE TABLE sf_launch.early_access_leads(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK(length(name) BETWEEN 2 AND 120),
  email text NOT NULL CHECK(length(email) BETWEEN 3 AND 254),
  company text CHECK(company IS NULL OR length(company) <= 160),
  role text CHECK(role IS NULL OR length(role) <= 120),
  desired_plan text NOT NULL CHECK(desired_plan IN ('developer','pro','business','founding','unsure')),
  ai_tools text[] NOT NULL DEFAULT '{}'::text[],
  project_summary text NOT NULL CHECK(length(project_summary) BETWEEN 10 AND 3000),
  repo_url text CHECK(repo_url IS NULL OR length(repo_url) <= 500),
  source text NOT NULL DEFAULT 'website',
  status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','qualified','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX early_access_leads_email_unique
  ON sf_launch.early_access_leads ((lower(email)));
CREATE INDEX early_access_leads_created_at
  ON sf_launch.early_access_leads (created_at DESC);

GRANT USAGE ON SCHEMA sf_launch TO sf_memory_app;
GRANT INSERT ON sf_launch.early_access_leads TO sf_memory_app;
