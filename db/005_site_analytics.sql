CREATE TABLE sf_launch.site_analytics_events(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_name text NOT NULL CHECK(event_name IN ('page_view','run_protected_change','watch_demo','open_docs','open_api','open_demo','copy_example','early_access_submit','layer_select')),
  path text NOT NULL CHECK(length(path) BETWEEN 1 AND 256),
  visitor_id uuid NOT NULL,
  session_id uuid NOT NULL,
  referrer text CHECK(referrer IS NULL OR length(referrer) <= 512),
  device_type text NOT NULL CHECK(length(device_type) BETWEEN 1 AND 32),
  browser_name text NOT NULL CHECK(length(browser_name) BETWEEN 1 AND 64),
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX site_analytics_events_time ON sf_launch.site_analytics_events(occurred_at DESC);
CREATE INDEX site_analytics_events_path ON sf_launch.site_analytics_events(path,occurred_at DESC);
CREATE INDEX site_analytics_events_visitor ON sf_launch.site_analytics_events(visitor_id,occurred_at DESC);

GRANT INSERT,SELECT ON sf_launch.site_analytics_events TO sf_memory_app;
GRANT USAGE,SELECT ON SEQUENCE sf_launch.site_analytics_events_id_seq TO sf_memory_app;
