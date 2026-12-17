import {db} from './db.mjs';

export const analyticsEvents=new Set([
  'page_view',
  'run_protected_change',
  'watch_demo',
  'open_docs',
  'open_api',
  'open_demo',
  'copy_example',
  'early_access_submit',
  'layer_select'
]);

export async function recordAnalyticsEvent(event){
  await db().query(
    `INSERT INTO sf_launch.site_analytics_events
      (event_name,path,visitor_id,session_id,referrer,device_type,browser_name,location)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
    [event.eventName,event.path,event.visitorId,event.sessionId,event.referrer,event.deviceType,event.browserName,event.location]
  );
}

export async function getAnalyticsOverview(days=30){
  const range=Math.min(90,Math.max(1,Number(days)||30));
  const [summary,daily,pages,events,referrers,recent]=await Promise.all([
    db().query(
      `SELECT
         count(*) FILTER (WHERE event_name='page_view')::int AS page_views,
         count(DISTINCT visitor_id)::int AS unique_visitors,
         count(DISTINCT session_id)::int AS sessions,
         count(*) FILTER (WHERE event_name<>'page_view')::int AS interactions
       FROM sf_launch.site_analytics_events
       WHERE occurred_at >= current_date - ($1::int - 1)`,[range]
    ),
    db().query(
      `WITH days AS (
         SELECT generate_series(current_date - ($1::int - 1),current_date,interval '1 day')::date AS day
       ), counts AS (
         SELECT occurred_at::date AS day,
           count(*) FILTER (WHERE event_name='page_view')::int AS page_views,
           count(*) FILTER (WHERE event_name<>'page_view')::int AS interactions
         FROM sf_launch.site_analytics_events
         WHERE occurred_at >= current_date - ($1::int - 1)
         GROUP BY occurred_at::date
       )
       SELECT days.day,coalesce(counts.page_views,0)::int AS page_views,coalesce(counts.interactions,0)::int AS interactions
       FROM days LEFT JOIN counts USING(day) ORDER BY days.day`,[range]
    ),
    db().query(
      `SELECT path,count(*) FILTER (WHERE event_name='page_view')::int AS page_views,count(*)::int AS total
       FROM sf_launch.site_analytics_events
       WHERE occurred_at >= current_date - ($1::int - 1)
       GROUP BY path ORDER BY page_views DESC,total DESC,path LIMIT 8`,[range]
    ),
    db().query(
      `SELECT event_name,count(*)::int AS total
       FROM sf_launch.site_analytics_events
       WHERE occurred_at >= current_date - ($1::int - 1)
       GROUP BY event_name ORDER BY total DESC,event_name LIMIT 8`,[range]
    ),
    db().query(
      `SELECT coalesce(referrer,'Direct / unknown') AS referrer,count(*)::int AS total
       FROM sf_launch.site_analytics_events
       WHERE occurred_at >= current_date - ($1::int - 1)
       GROUP BY referrer ORDER BY total DESC,referrer LIMIT 8`,[range]
    ),
    db().query(
      `SELECT event_name,path,device_type,browser_name,location,occurred_at
       FROM sf_launch.site_analytics_events
       WHERE occurred_at >= current_date - ($1::int - 1)
       ORDER BY occurred_at DESC,id DESC LIMIT 50`,[range]
    )
  ]);

  return {
    days:range,
    summary:summary.rows[0]??{page_views:0,unique_visitors:0,sessions:0,interactions:0},
    daily:daily.rows,
    pages:pages.rows,
    events:events.rows,
    referrers:referrers.rows,
    recent:recent.rows
  };
}
