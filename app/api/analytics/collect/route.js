import {analyticsEvents,recordAnalyticsEvent} from '../../../../lib/analytics.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';

const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function response(status=204){
  return new Response(null,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}

function browserName(userAgent){
  if(/Edg\//i.test(userAgent))return 'Edge';
  if(/Chrome\//i.test(userAgent)&&!/OPR\//i.test(userAgent))return 'Chrome';
  if(/Firefox\//i.test(userAgent))return 'Firefox';
  if(/Safari\//i.test(userAgent)&&!/Chrome\//i.test(userAgent))return 'Safari';
  if(/OPR\//i.test(userAgent))return 'Opera';
  return 'Other';
}

function deviceType(userAgent){
  if(/bot|crawler|spider|headless/i.test(userAgent))return 'Bot';
  if(/tablet|ipad/i.test(userAgent))return 'Tablet';
  if(/mobile|iphone|android/i.test(userAgent))return 'Mobile';
  return 'Desktop';
}

function referrerOrigin(value){
  if(!value)return null;
  try{
    const url=new URL(value);
    return ['http:','https:'].includes(url.protocol)?url.origin:null;
  }catch{return null;}
}

function locationFromHeaders(req){
  const values=[
    req.headers.get('x-vercel-ip-city'),
    req.headers.get('x-vercel-ip-country-region'),
    req.headers.get('x-vercel-ip-country')||req.headers.get('cf-ipcountry')
  ].map(value=>{
    if(!value)return null;
    try{return decodeURIComponent(value).replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,80)||null;}
    catch{return value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,80)||null;}
  });
  return values.filter(Boolean).join(', ')||null;
}

function invalid(value,max){return typeof value!=='string'||value.length<1||value.length>max||/[\u0000-\u001f\u007f]/.test(value);}

export async function POST(req){
  try{
    if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')??''))return response(415);
    const raw=await req.text();
    if(Buffer.byteLength(raw,'utf8')>8_192)return response(413);
    const body=JSON.parse(raw||'{}');
    const eventName=body?.event_name;
    const path=body?.path;
    const visitorId=body?.visitor_id;
    const sessionId=body?.session_id;
    if(!analyticsEvents.has(eventName)||invalid(path,256)||!path.startsWith('/')||!uuidPattern.test(visitorId)||!uuidPattern.test(sessionId))return response(400);

    await recordAnalyticsEvent({
      eventName,
      path,
      visitorId,
      sessionId,
      referrer:referrerOrigin(req.headers.get('referer')),
      deviceType:deviceType(req.headers.get('user-agent')??''),
      browserName:browserName(req.headers.get('user-agent')??''),
      location:locationFromHeaders(req)
    });
    return response();
  }catch(error){
    // Analytics must never interrupt the public site. A missing database or
    // unapplied migration is surfaced in the protected dashboard instead.
    const silentCodes=new Set(['42P01','3D000','ECONNREFUSED','ENOTFOUND']);
    if(!silentCodes.has(error?.code))console.error('analytics collection failed',error?.code??error?.message??'unknown');
    return response();
  }
}
