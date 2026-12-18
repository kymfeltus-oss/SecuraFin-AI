ALTER TABLE sf_mem.api_keys DROP CONSTRAINT IF EXISTS api_keys_scopes_check;
ALTER TABLE sf_mem.api_keys ADD CONSTRAINT api_keys_scopes_check
  CHECK(scopes <@ ARRAY['memory:read','memory:write','audit:read','billing:manage']::text[] AND cardinality(scopes)>0);

CREATE TABLE sf_mem.billing_customers(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  stripe_customer_id text UNIQUE NOT NULL,
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(tenant_id,project_id),
  FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id)
);

CREATE TABLE sf_mem.billing_subscriptions(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  stripe_customer_id text NOT NULL,
  stripe_subscription_id text UNIQUE NOT NULL,
  price_id text,
  plan text,
  status text NOT NULL,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id)
);

CREATE TABLE sf_mem.billing_entitlements(
  tenant_id uuid NOT NULL,
  project_id uuid NOT NULL,
  plan text NOT NULL,
  status text NOT NULL,
  active boolean NOT NULL DEFAULT false,
  stripe_subscription_id text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(tenant_id,project_id),
  FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id)
);

CREATE TABLE sf_mem.billing_events(
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  tenant_id uuid,
  project_id uuid,
  processed_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(tenant_id,project_id) REFERENCES sf_mem.projects(tenant_id,id)
);

CREATE INDEX billing_subscriptions_project ON sf_mem.billing_subscriptions(tenant_id,project_id,updated_at DESC);
CREATE INDEX billing_events_project ON sf_mem.billing_events(tenant_id,project_id,processed_at DESC);

DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['billing_customers','billing_subscriptions','billing_entitlements','billing_events'] LOOP
  EXECUTE format('ALTER TABLE sf_mem.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE sf_mem.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('CREATE POLICY project_isolation ON sf_mem.%I USING (tenant_id = nullif(current_setting(''sf.tenant'',true),'''')::uuid AND project_id = nullif(current_setting(''sf.project'',true),'''')::uuid) WITH CHECK (tenant_id = nullif(current_setting(''sf.tenant'',true),'''')::uuid AND project_id = nullif(current_setting(''sf.project'',true),'''')::uuid)',t);
END LOOP; END $$;

CREATE FUNCTION sf_mem.apply_billing_event(
  p_event_id text,
  p_event_type text,
  p_payload jsonb,
  p_tenant_id uuid,
  p_project_id uuid,
  p_customer_id text,
  p_email text,
  p_subscription_id text,
  p_price_id text,
  p_plan text,
  p_status text,
  p_cancel_at_period_end boolean,
  p_period_start timestamptz,
  p_period_end timestamptz
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=pg_catalog,sf_mem AS $$
DECLARE
  v_tenant_id uuid := p_tenant_id;
  v_project_id uuid := p_project_id;
  v_existing_plan text;
  v_active boolean;
  v_status text := coalesce(p_status,p_event_type);
BEGIN
  INSERT INTO sf_mem.billing_events(event_id,event_type,payload,tenant_id,project_id)
  VALUES(p_event_id,p_event_type,p_payload,v_tenant_id,v_project_id)
  ON CONFLICT(event_id) DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;

  IF v_tenant_id IS NULL OR v_project_id IS NULL THEN
    SELECT tenant_id,project_id INTO v_tenant_id,v_project_id
    FROM sf_mem.billing_subscriptions
    WHERE stripe_subscription_id=p_subscription_id;
  END IF;
  IF v_tenant_id IS NULL OR v_project_id IS NULL THEN
    SELECT tenant_id,project_id INTO v_tenant_id,v_project_id
    FROM sf_mem.billing_customers
    WHERE stripe_customer_id=p_customer_id;
  END IF;

  UPDATE sf_mem.billing_events SET tenant_id=v_tenant_id,project_id=v_project_id WHERE event_id=p_event_id;
  IF v_tenant_id IS NULL OR v_project_id IS NULL THEN RETURN true; END IF;

  IF p_customer_id IS NOT NULL THEN
    INSERT INTO sf_mem.billing_customers(tenant_id,project_id,stripe_customer_id,email)
    VALUES(v_tenant_id,v_project_id,p_customer_id,p_email)
    ON CONFLICT(tenant_id,project_id) DO UPDATE SET
      stripe_customer_id=excluded.stripe_customer_id,
      email=coalesce(excluded.email,sf_mem.billing_customers.email),
      updated_at=now();
  END IF;

  IF p_subscription_id IS NOT NULL THEN
    INSERT INTO sf_mem.billing_subscriptions(
      tenant_id,project_id,stripe_customer_id,stripe_subscription_id,price_id,plan,status,
      cancel_at_period_end,current_period_start,current_period_end
    ) VALUES(
      v_tenant_id,v_project_id,p_customer_id,p_subscription_id,p_price_id,p_plan,coalesce(p_status,'active'),
      coalesce(p_cancel_at_period_end,false),p_period_start,p_period_end
    )
    ON CONFLICT(stripe_subscription_id) DO UPDATE SET
      tenant_id=excluded.tenant_id,
      project_id=excluded.project_id,
      stripe_customer_id=coalesce(excluded.stripe_customer_id,sf_mem.billing_subscriptions.stripe_customer_id),
      price_id=coalesce(excluded.price_id,sf_mem.billing_subscriptions.price_id),
      plan=coalesce(excluded.plan,sf_mem.billing_subscriptions.plan),
      status=excluded.status,
      cancel_at_period_end=excluded.cancel_at_period_end,
      current_period_start=coalesce(excluded.current_period_start,sf_mem.billing_subscriptions.current_period_start),
      current_period_end=coalesce(excluded.current_period_end,sf_mem.billing_subscriptions.current_period_end),
      updated_at=now();
  END IF;

  SELECT plan INTO v_existing_plan FROM sf_mem.billing_entitlements WHERE tenant_id=v_tenant_id AND project_id=v_project_id;
  IF p_event_type IN ('checkout.session.completed','checkout.session.async_payment_succeeded') THEN
    v_active := true;
  ELSIF p_event_type='checkout.session.async_payment_failed' THEN
    v_active := false;
  ELSIF p_status IS NOT NULL THEN
    v_active := p_status IN ('active','trialing');
  ELSE
    RETURN true;
  END IF;

  IF coalesce(p_plan,v_existing_plan) IS NOT NULL THEN
    INSERT INTO sf_mem.billing_entitlements(tenant_id,project_id,plan,status,active,stripe_subscription_id)
    VALUES(v_tenant_id,v_project_id,coalesce(p_plan,v_existing_plan),v_status,v_active,p_subscription_id)
    ON CONFLICT(tenant_id,project_id) DO UPDATE SET
      plan=coalesce(excluded.plan,sf_mem.billing_entitlements.plan),
      status=excluded.status,
      active=excluded.active,
      stripe_subscription_id=coalesce(excluded.stripe_subscription_id,sf_mem.billing_entitlements.stripe_subscription_id),
      updated_at=now();
  END IF;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION sf_mem.apply_billing_event(text,text,jsonb,uuid,uuid,text,text,text,text,text,text,boolean,timestamptz,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sf_mem.apply_billing_event(text,text,jsonb,uuid,uuid,text,text,text,text,text,text,boolean,timestamptz,timestamptz) TO sf_memory_app;
GRANT SELECT,INSERT,UPDATE ON sf_mem.billing_customers,sf_mem.billing_subscriptions,sf_mem.billing_entitlements TO sf_memory_app;
