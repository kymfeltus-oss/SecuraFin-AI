ALTER TABLE sf_launch.site_analytics_events
  ADD COLUMN IF NOT EXISTS location text CHECK(location IS NULL OR length(location) <= 180);
