import {adminIsConfigured,createAdminSession,validateAdminCredentials} from '../../../../lib/admin-auth.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';

function json(body,status=200){
  return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}

function publicOrigin(req){
  const forwardedProto=req.headers.get('x-forwarded-proto')?.split(',')[0].trim()||new URL(req.url).protocol.replace(':','');
  const forwardedHost=req.headers.get('x-forwarded-host')?.split(',')[0].trim()||req.headers.get('host')||new URL(req.url).host;
  return forwardedHost?`${forwardedProto}://${forwardedHost}`:null;
}

function configuredOrigins(){
  return (process.env.ADMIN_ALLOWED_ORIGINS??'').split(',').map(value=>value.trim().replace(/\/$/,'')).filter(Boolean);
}

export async function POST(req){
  try{
    const origin=req.headers.get('origin');
    if(origin){
      const allowed=new Set([publicOrigin(req),...configuredOrigins()].filter(Boolean));
      if(!allowed.has(origin.replace(/\/$/,'')))return json({ok:false,error:'Invalid request origin.'},403);
    }
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')??''))return json({ok:false,error:'Use application/json.'},415);
    const raw=await req.text();
    if(Buffer.byteLength(raw,'utf8')>8_192)return json({ok:false,error:'Request is too large.'},413);
    const body=JSON.parse(raw||'{}');
    if(typeof body.email!=='string'||body.email.length>254||typeof body.password!=='string'||body.password.length>256)return json({ok:false,error:'Enter a valid email and password.'},400);
    if(!adminIsConfigured())return json({ok:false,error:'Admin login is not configured on this deployment.'},503);
    const result=validateAdminCredentials(body.email,body.password);
    if(!result.ok)return json({ok:false,error:'Invalid administrator credentials.'},401);
    await createAdminSession(result.email);
    return json({ok:true});
  }catch{
    return json({ok:false,error:'Unable to sign in.'},400);
  }
}
