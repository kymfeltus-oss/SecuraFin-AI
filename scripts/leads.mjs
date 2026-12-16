import pg from 'pg';
const url=process.env.ADMIN_DATABASE_URL;
if(!url) throw new Error('ADMIN_DATABASE_URL is required in .env.admin');
const pool=new pg.Pool({connectionString:url,max:1,connectionTimeoutMillis:5000});
try{
  const r=await pool.query(`SELECT created_at,name,email,company,desired_plan,ai_tools,status,repo_url,project_summary FROM sf_launch.early_access_leads ORDER BY created_at DESC LIMIT 100`);
  if(!r.rowCount){console.log('No early-access leads yet.');}
  else console.table(r.rows.map(x=>({created_at:x.created_at.toISOString(),name:x.name,email:x.email,company:x.company??'',plan:x.desired_plan,tools:(x.ai_tools??[]).join(','),status:x.status,repo:x.repo_url??'',summary:x.project_summary.slice(0,80)})));
} finally {await pool.end();}
