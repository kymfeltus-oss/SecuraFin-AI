CREATE SCHEMA sf_mem;
REVOKE ALL ON SCHEMA sf_mem FROM PUBLIC;
CREATE TABLE sf_mem.tenants(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK(length(name) BETWEEN 1 AND 120));
CREATE TABLE sf_mem.projects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES sf_mem.tenants(id), name text NOT NULL CHECK(length(name) BETWEEN 1 AND 120), UNIQUE(tenant_id,id));
CREATE TABLE sf_mem.api_keys(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL, project_id uuid NOT NULL, digest text UNIQUE NOT NULL CHECK(length(digest)=64), label text NOT NULL, scopes text[] NOT NULL CHECK(scopes <@ ARRAY['memory:read','memory:write','audit:read']::text[] AND cardinality(scopes)>0), created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, revoked_at timestamptz, rate_window timestamptz, rate_count integer NOT NULL DEFAULT 0, FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id));
CREATE TABLE sf_mem.records(tenant_id uuid NOT NULL, project_id uuid NOT NULL, slug text NOT NULL CHECK(slug ~ '^[a-z0-9][a-z0-9_-]{0,79}$'), kind text NOT NULL CHECK(kind IN ('architecture','business_rule','decision','design_standard','protected_component','test_requirement','security_requirement','integration','operational_note','requirement')), title text NOT NULL CHECK(length(title) BETWEEN 1 AND 200), content jsonb NOT NULL CHECK(jsonb_typeof(content)='object' AND octet_length(content::text)<=65536), source text CHECK(length(source)<=500), status text NOT NULL CHECK(status IN ('active','archived')), version integer NOT NULL CHECK(version BETWEEN 1 AND 100), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(tenant_id,project_id,slug), FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id));
CREATE TABLE sf_mem.revisions(tenant_id uuid NOT NULL, project_id uuid NOT NULL, slug text NOT NULL, version integer NOT NULL, snapshot jsonb NOT NULL, key_id uuid NOT NULL REFERENCES sf_mem.api_keys(id), reason text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(tenant_id,project_id,slug,version), FOREIGN KEY(tenant_id,project_id,slug) REFERENCES sf_mem.records(tenant_id,project_id,slug));
CREATE TABLE sf_mem.audit(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, tenant_id uuid NOT NULL, project_id uuid NOT NULL, key_id uuid NOT NULL REFERENCES sf_mem.api_keys(id), action text NOT NULL, slug text NOT NULL, version integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id));
CREATE INDEX audit_project_id ON sf_mem.audit(tenant_id,project_id,id);
-- Fail closed unless the trusted API sets a transaction-local authenticated context.
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['records','revisions','audit'] LOOP
 EXECUTE format('ALTER TABLE sf_mem.%I ENABLE ROW LEVEL SECURITY',t);
 EXECUTE format('ALTER TABLE sf_mem.%I FORCE ROW LEVEL SECURITY',t);
 EXECUTE format('CREATE POLICY project_isolation ON sf_mem.%I USING (tenant_id = nullif(current_setting(''sf.tenant'',true),'''')::uuid AND project_id = nullif(current_setting(''sf.project'',true),'''')::uuid) WITH CHECK (tenant_id = nullif(current_setting(''sf.tenant'',true),'''')::uuid AND project_id = nullif(current_setting(''sf.project'',true),'''')::uuid)',t);
END LOOP; END $$;
-- Authenticate high-entropy hashed keys without granting the runtime access to the key table.
CREATE FUNCTION sf_mem.meter_key(p_digest text) RETURNS TABLE(tenant_id uuid,project_id uuid,key_id uuid,scopes text[],allowed boolean) LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,sf_mem AS $$
 UPDATE sf_mem.api_keys k SET rate_window=date_trunc('minute',statement_timestamp()), rate_count=CASE WHEN k.rate_window=date_trunc('minute',statement_timestamp()) THEN least(k.rate_count+1,121) ELSE 1 END WHERE k.digest=p_digest AND k.revoked_at IS NULL AND k.expires_at>statement_timestamp() RETURNING k.tenant_id,k.project_id,k.id,k.scopes,k.rate_count<=120;
$$;
CREATE FUNCTION sf_mem.lock_key(p_digest text) RETURNS TABLE(tenant_id uuid,project_id uuid,key_id uuid,scopes text[]) LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,sf_mem AS $$
 SELECT k.tenant_id,k.project_id,k.id,k.scopes FROM sf_mem.api_keys k WHERE k.digest=p_digest AND k.revoked_at IS NULL AND k.expires_at>statement_timestamp() FOR SHARE;
$$;
REVOKE ALL ON FUNCTION sf_mem.meter_key(text),sf_mem.lock_key(text) FROM PUBLIC;
GRANT USAGE ON SCHEMA sf_mem TO sf_memory_app;
GRANT EXECUTE ON FUNCTION sf_mem.meter_key(text),sf_mem.lock_key(text) TO sf_memory_app;
GRANT SELECT,INSERT,UPDATE ON sf_mem.records TO sf_memory_app;
GRANT SELECT,INSERT ON sf_mem.revisions,sf_mem.audit TO sf_memory_app;
GRANT USAGE ON SEQUENCE sf_mem.audit_id_seq TO sf_memory_app;
