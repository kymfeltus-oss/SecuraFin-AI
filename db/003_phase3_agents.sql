CREATE TABLE sf_mem.agents(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  name text NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
  provider text NOT NULL CHECK(length(provider) BETWEEN 1 AND 80),
  external_ref text CHECK(length(external_ref) <= 200),
  status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','revoked')),
  allowed_kinds text[] NOT NULL DEFAULT ARRAY['architecture','business_rule','decision','design_standard','protected_component','test_requirement','security_requirement','integration','operational_note','requirement']::text[] CHECK(allowed_kinds <@ ARRAY['architecture','business_rule','decision','design_standard','protected_component','test_requirement','security_requirement','integration','operational_note','requirement']::text[] AND cardinality(allowed_kinds)>0),
  min_importance smallint NOT NULL DEFAULT 1 CHECK(min_importance BETWEEN 1 AND 5),
  max_context_records smallint NOT NULL DEFAULT 100 CHECK(max_context_records BETWEEN 1 AND 250),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE(tenant_id,project_id,id),
  FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id)
);
CREATE INDEX agents_project ON sf_mem.agents(tenant_id,project_id,created_at DESC);
CREATE UNIQUE INDEX agents_external_ref_unique ON sf_mem.agents(tenant_id,project_id,provider,external_ref) WHERE external_ref IS NOT NULL;

CREATE TABLE sf_mem.agent_keys(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  agent_id uuid NOT NULL,
  digest text UNIQUE NOT NULL CHECK(length(digest)=64),
  label text NOT NULL CHECK(length(label) BETWEEN 1 AND 120),
  scopes text[] NOT NULL CHECK(scopes <@ ARRAY['context:read','change:submit','change:read']::text[] AND cardinality(scopes)>0),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  rate_window timestamptz,
  rate_count integer NOT NULL DEFAULT 0,
  FOREIGN KEY(tenant_id,project_id,agent_id) REFERENCES sf_mem.agents(tenant_id,project_id,id)
);
CREATE INDEX agent_keys_agent ON sf_mem.agent_keys(tenant_id,project_id,agent_id,created_at DESC);

CREATE TABLE sf_mem.change_intents(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  agent_id uuid NOT NULL,
  title text NOT NULL CHECK(length(title) BETWEEN 1 AND 200),
  summary text NOT NULL CHECK(length(summary) BETWEEN 1 AND 2000),
  changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='array' AND jsonb_array_length(changes) BETWEEN 1 AND 25),
  acknowledged_protections text[] NOT NULL DEFAULT '{}'::text[],
  context_fingerprint text NOT NULL CHECK(context_fingerprint ~ '^[a-f0-9]{64}$'),
  status text NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted','allowed','review_required','blocked')),
  validation jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(tenant_id,project_id,agent_id) REFERENCES sf_mem.agents(tenant_id,project_id,id)
);
CREATE INDEX change_intents_agent ON sf_mem.change_intents(tenant_id,project_id,agent_id,created_at DESC);

CREATE TABLE sf_mem.agent_activity(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  agent_id uuid NOT NULL,
  agent_key_id uuid NOT NULL REFERENCES sf_mem.agent_keys(id),
  action text NOT NULL CHECK(length(action) BETWEEN 1 AND 100),
  resource_type text NOT NULL CHECK(length(resource_type) BETWEEN 1 AND 80),
  resource_id text CHECK(length(resource_id) <= 200),
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(details)='object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(tenant_id,project_id,agent_id) REFERENCES sf_mem.agents(tenant_id,project_id,id)
);
CREATE INDEX agent_activity_project ON sf_mem.agent_activity(tenant_id,project_id,agent_id,id DESC);

CREATE TABLE sf_mem.agent_usage_events(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  agent_id uuid NOT NULL,
  agent_key_id uuid NOT NULL REFERENCES sf_mem.agent_keys(id),
  request_id uuid NOT NULL,
  method text NOT NULL CHECK(method IN ('GET','POST')),
  route text NOT NULL CHECK(length(route) BETWEEN 1 AND 240),
  units integer NOT NULL DEFAULT 1 CHECK(units BETWEEN 1 AND 100000),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(tenant_id,project_id,agent_id) REFERENCES sf_mem.agents(tenant_id,project_id,id)
);
CREATE INDEX agent_usage_project ON sf_mem.agent_usage_events(tenant_id,project_id,created_at DESC,id DESC);

DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['agents','agent_keys','change_intents','agent_activity','agent_usage_events'] LOOP
 EXECUTE format('ALTER TABLE sf_mem.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE sf_mem.%I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY project_isolation ON sf_mem.%I USING (tenant_id = nullif(current_setting(''sf.tenant'',true),'''')::uuid AND project_id = nullif(current_setting(''sf.project'',true),'''')::uuid) WITH CHECK (tenant_id = nullif(current_setting(''sf.tenant'',true),'''')::uuid AND project_id = nullif(current_setting(''sf.project'',true),'''')::uuid)',t);
END LOOP; END $$;

CREATE FUNCTION sf_mem.issue_agent_key(p_agent_id uuid,p_digest text,p_label text,p_scopes text[],p_days integer)
RETURNS TABLE(id uuid,agent_id uuid,scopes text[],expires_at timestamptz)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,sf_mem AS $$
 INSERT INTO sf_mem.agent_keys(tenant_id,project_id,agent_id,digest,label,scopes,expires_at)
 SELECT a.tenant_id,a.project_id,a.id,p_digest,p_label,p_scopes,now()+(p_days * interval '1 day')
 FROM sf_mem.agents a
 WHERE a.id=p_agent_id AND a.status='active'
   AND a.tenant_id=nullif(current_setting('sf.tenant',true),'')::uuid
   AND a.project_id=nullif(current_setting('sf.project',true),'')::uuid
 RETURNING agent_keys.id,agent_keys.agent_id,agent_keys.scopes,agent_keys.expires_at;
$$;

CREATE FUNCTION sf_mem.revoke_agent_credentials(p_agent_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,sf_mem AS $$
DECLARE n integer;
BEGIN
 UPDATE sf_mem.agent_keys SET revoked_at=coalesce(revoked_at,now())
 WHERE agent_id=p_agent_id
   AND tenant_id=nullif(current_setting('sf.tenant',true),'')::uuid
   AND project_id=nullif(current_setting('sf.project',true),'')::uuid
   AND revoked_at IS NULL;
 GET DIAGNOSTICS n = ROW_COUNT;
 RETURN n;
END $$;

CREATE FUNCTION sf_mem.meter_agent(p_digest text)
RETURNS TABLE(tenant_id uuid,project_id uuid,agent_id uuid,agent_key_id uuid,scopes text[],allowed boolean)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,sf_mem AS $$
 UPDATE sf_mem.agent_keys k
 SET rate_window=date_trunc('minute',statement_timestamp()),
     rate_count=CASE WHEN k.rate_window=date_trunc('minute',statement_timestamp()) THEN least(k.rate_count+1,121) ELSE 1 END
 FROM sf_mem.agents a
 WHERE k.digest=p_digest AND k.revoked_at IS NULL AND k.expires_at>statement_timestamp()
   AND a.id=k.agent_id AND a.tenant_id=k.tenant_id AND a.project_id=k.project_id AND a.status='active'
 RETURNING k.tenant_id,k.project_id,k.agent_id,k.id,k.scopes,k.rate_count<=120;
$$;

CREATE FUNCTION sf_mem.lock_agent(p_digest text)
RETURNS TABLE(tenant_id uuid,project_id uuid,agent_id uuid,agent_key_id uuid,scopes text[],agent_name text,provider text,allowed_kinds text[],min_importance smallint,max_context_records smallint)
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,sf_mem AS $$
 SELECT k.tenant_id,k.project_id,k.agent_id,k.id,k.scopes,a.name,a.provider,a.allowed_kinds,a.min_importance,a.max_context_records
 FROM sf_mem.agent_keys k JOIN sf_mem.agents a ON a.id=k.agent_id AND a.tenant_id=k.tenant_id AND a.project_id=k.project_id
 WHERE k.digest=p_digest AND k.revoked_at IS NULL AND k.expires_at>statement_timestamp() AND a.status='active'
 FOR SHARE OF k,a;
$$;

REVOKE ALL ON FUNCTION sf_mem.issue_agent_key(uuid,text,text,text[],integer),sf_mem.revoke_agent_credentials(uuid),sf_mem.meter_agent(text),sf_mem.lock_agent(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sf_mem.issue_agent_key(uuid,text,text,text[],integer),sf_mem.revoke_agent_credentials(uuid),sf_mem.meter_agent(text),sf_mem.lock_agent(text) TO sf_memory_app;
GRANT SELECT,INSERT,UPDATE ON sf_mem.agents TO sf_memory_app;
GRANT SELECT,INSERT,UPDATE ON sf_mem.change_intents TO sf_memory_app;
GRANT SELECT,INSERT ON sf_mem.agent_activity,sf_mem.agent_usage_events TO sf_memory_app;
GRANT USAGE ON SEQUENCE sf_mem.agent_activity_id_seq,sf_mem.agent_usage_events_id_seq TO sf_memory_app;
