import {redirect} from 'next/navigation';
import {getAdminSession} from '../../../lib/admin-auth.mjs';
import {getAnalyticsOverview} from '../../../lib/analytics.mjs';
import styles from '../admin.module.css';

export const dynamic='force-dynamic';

const ranges=[7,30,90];

function number(value){return new Intl.NumberFormat('en-US').format(Number(value)||0);}
function date(value){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric'}).format(new Date(value));}
function dateTime(value){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(value));}
function label(value){return value.replaceAll('_',' ');}

export default async function AnalyticsPage({searchParams}){
  const session=await getAdminSession();
  if(!session)redirect('/admin/login');
  const params=await searchParams;
  const days=ranges.includes(Number(params?.days))?Number(params.days):30;
  const view=params?.view==='activity'?'activity':'overview';
  let data=null;
  let error='';
  try{data=await getAnalyticsOverview(days);}catch(nextError){error=nextError?.code==='42P01'?'The analytics migration has not been applied yet. Run the database migration, then refresh this page.':'Analytics data is temporarily unavailable.';}
  const maxViews=Math.max(1,...(data?.daily??[]).map(item=>Number(item.page_views)||0));

  return (
    <main className={styles.shell}>
      <header className={styles.dashboardHeader}>
        <a className={styles.brand} href="/" aria-label="SecuraFin-AI home"><span className={styles.brandMark}><span>SF</span></span><span>SECURAFIN-AI</span></a>
        <div className={styles.headerRight}>
          <span className={styles.adminEmail}>{session.email}</span>
          <form action="/api/admin/logout" method="post"><button className={styles.logout} type="submit">Sign out</button></form>
        </div>
      </header>
      <section className={styles.dashboard}>
        <div className={styles.topline}>
          <div>
            <div className={styles.kicker}>PRIVATE OPERATIONS / WEBSITE INTELLIGENCE</div>
            <h1 className={styles.title}>Analytics control.</h1>
            <p className={styles.intro}>A live read on who is reaching SecuraFin-AI, what they explore and which actions move them forward.</p>
          </div>
          <div className={styles.range} aria-label="Analytics date range">
            {ranges.map(range=><a className={range===days?styles.active:''} href={`/admin/analytics?days=${range}&view=${view}`} key={range}>{range} days</a>)}
          </div>
        </div>

        <nav className={styles.tabs} aria-label="Analytics views">
          <a className={`${styles.tab} ${view==='overview'?styles.active:''}`} href={`/admin/analytics?days=${days}&view=overview`}>Overview</a>
          <a className={`${styles.tab} ${view==='activity'?styles.active:''}`} href={`/admin/analytics?days=${days}&view=activity`}>Activity stream</a>
        </nav>

        {error&&<div className={`${styles.notice} ${styles.errorPanel}`}>{error}</div>}

        <div className={styles.metricGrid}>
          <article className={styles.metric}><span className={styles.metricLabel}>Page views</span><strong className={styles.metricValue}>{data?number(data.summary.page_views):'—'}</strong></article>
          <article className={styles.metric}><span className={styles.metricLabel}>Unique visitors</span><strong className={styles.metricValue}>{data?number(data.summary.unique_visitors):'—'}</strong></article>
          <article className={styles.metric}><span className={styles.metricLabel}>Sessions</span><strong className={styles.metricValue}>{data?number(data.summary.sessions):'—'}</strong></article>
          <article className={styles.metric}><span className={styles.metricLabel}>Interactions</span><strong className={styles.metricValue}>{data?number(data.summary.interactions):'—'}</strong></article>
        </div>

        {view==='overview'?<>
          <div className={styles.contentGrid}>
            <section className={styles.panel}>
              <div className={styles.panelHeader}><h2 className={styles.panelTitle}>Traffic pulse</h2><span className={styles.panelMeta}>daily page views</span></div>
              {data?.daily?.length?<div className={styles.chart}>{data.daily.map(item=><div className={styles.barWrap} key={item.day}><div className={styles.barTrack}><div className={styles.bar} style={{height:`${Math.max(item.page_views?4:1,(Number(item.page_views)/maxViews)*100)}%`}} title={`${item.page_views} page views`} /></div><span className={styles.barLabel}>{date(item.day)}</span></div>)}</div>:<div className={styles.empty}>No traffic recorded in this range.</div>}
            </section>
            <section className={styles.panel}><div className={styles.panelHeader}><h2 className={styles.panelTitle}>Top pages</h2><span className={styles.panelMeta}>{days}d</span></div><ul className={styles.list}>{data?.pages?.length?data.pages.map(item=><li className={styles.listItem} key={item.path}><span>{item.path}</span><strong>{number(item.page_views)}</strong></li>):<li className={styles.empty}>No page data yet.</li>}</ul></section>
          </div>
          <div className={styles.contentGrid}>
            <section className={styles.panel}><div className={styles.panelHeader}><h2 className={styles.panelTitle}>Interaction events</h2><span className={styles.panelMeta}>selected product actions</span></div><ul className={styles.list}>{data?.events?.length?data.events.map(item=><li className={styles.listItem} key={item.event_name}><span>{label(item.event_name)}</span><strong>{number(item.total)}</strong></li>):<li className={styles.empty}>No interactions recorded yet.</li>}</ul></section>
            <section className={styles.panel}><div className={styles.panelHeader}><h2 className={styles.panelTitle}>Referrers</h2><span className={styles.panelMeta}>traffic sources</span></div><ul className={styles.list}>{data?.referrers?.length?data.referrers.map(item=><li className={styles.listItem} key={item.referrer}><span>{item.referrer}</span><strong>{number(item.total)}</strong></li>):<li className={styles.empty}>No referrer data yet.</li>}</ul></section>
          </div>
        </>:<section className={`${styles.panel} ${styles.tablePanel}`}>
          <div className={styles.panelHeader}><h2 className={styles.panelTitle}>Activity stream</h2><span className={styles.panelMeta}>latest 50 events</span></div>
          {data?.recent?.length?<table className={styles.table}><thead><tr><th>Event</th><th>Path</th><th>Location</th><th>Device</th><th>Browser</th><th>Time</th></tr></thead><tbody>{data.recent.map((item,index)=><tr key={`${item.occurred_at}-${index}`}><td>{label(item.event_name)}</td><td>{item.path}</td><td>{item.location||'Unknown / local'}</td><td>{item.device_type}</td><td>{item.browser_name}</td><td>{dateTime(item.occurred_at)}</td></tr>)}</tbody></table>:<div className={styles.empty}>No activity recorded in this range.</div>}
        </section>}
      </section>
    </main>
  );
}
