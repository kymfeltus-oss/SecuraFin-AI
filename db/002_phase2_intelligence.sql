CREATE FUNCTION sf_mem.valid_tags(p_tags text[]) RETURNS boolean
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
  SELECT coalesce(bool_and(t ~ '^[a-z0-9][a-z0-9_-]{0,39}$'), true)
  FROM unnest(p_tags) AS t;
$$;

ALTER TABLE sf_mem.records
  ADD COLUMN tags text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN approval_state text NOT NULL DEFAULT 'approved',
  ADD COLUMN importance smallint NOT NULL DEFAULT 3,
  ADD COLUMN agent_visible boolean NOT NULL DEFAULT true;

ALTER TABLE sf_mem.records
  ADD CONSTRAINT records_tags_limit CHECK (cardinality(tags) <= 20),
  ADD CONSTRAINT records_tags_format CHECK (sf_mem.valid_tags(tags)),
  ADD CONSTRAINT records_approval_state CHECK (approval_state IN ('draft','approved','deprecated')),
  ADD CONSTRAINT records_importance CHECK (importance BETWEEN 1 AND 5);

CREATE INDEX records_tags_gin ON sf_mem.records USING gin(tags);
CREATE INDEX records_context_rank ON sf_mem.records(tenant_id,project_id,status,approval_state,agent_visible,importance DESC,updated_at DESC);

CREATE TABLE sf_mem.usage_events(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  key_id uuid NOT NULL REFERENCES sf_mem.api_keys(id),
  request_id uuid NOT NULL,
  method text NOT NULL CHECK(method IN ('GET','POST','PATCH')),
  route text NOT NULL CHECK(length(route) BETWEEN 1 AND 240),
  units integer NOT NULL DEFAULT 1 CHECK(units BETWEEN 1 AND 100000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id)
);
CREATE INDEX usage_project_time ON sf_mem.usage_events(tenant_id,project_id,created_at DESC,id DESC);
ALTER TABLE sf_mem.usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE sf_mem.usage_events FORCE ROW LEVEL SECURITY;
CREATE POLICY project_isolation ON sf_mem.usage_events
  USING (tenant_id = nullif(current_setting('sf.tenant',true),'')::uuid AND project_id = nullif(current_setting('sf.project',true),'')::uuid)
  WITH CHECK (tenant_id = nullif(current_setting('sf.tenant',true),'')::uuid AND project_id = nullif(current_setting('sf.project',true),'')::uuid);

REVOKE ALL ON FUNCTION sf_mem.valid_tags(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sf_mem.valid_tags(text[]) TO sf_memory_app;
GRANT SELECT,INSERT ON sf_mem.usage_events TO sf_memory_app;
GRANT USAGE ON SEQUENCE sf_mem.usage_events_id_seq TO sf_memory_app;
