import {randomUUID} from 'node:crypto';
import {ApiError,fail,readJson} from './core.mjs';
import {withAuth,withAgentAuth} from './db.mjs';
import * as mem from './memory.mjs';
import * as agents from './agents.mjs';
import * as billing from './billing.mjs';
export function respond(body,status,id=randomUUID(),extra={}){return Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Request-Id':id,...extra}});}
export async function dispatch(req,path){const id=randomUUID();try{const m=req.method,q=new URL(req.url).searchParams;const body=(m==='POST'||m==='PATCH')?await readJson(req):null;let fn,scope='memory:read',status=200,agentAuth=false;const [base,s,action,extra]=path;
if(path.length===1&&base==='context'&&m==='GET')fn=(_c,a)=>({tenant_id:a.tenant_id,project_id:a.project_id,scopes:a.scopes,api_version:'v1',release:'0.3.0'});
else if(path.length===2&&base==='context'&&s==='resolve'&&m==='POST')fn=(c,a)=>mem.resolve(c,a,body);
else if(path.length===1&&base==='taxonomy'&&m==='GET')fn=()=>mem.taxonomy();
else if(path.length===1&&base==='usage'&&m==='GET'){scope='audit:read';fn=(c,a)=>mem.usage(c,a,q);}
else if(path.length===1&&base==='audit'&&m==='GET'){scope='audit:read';fn=(c,a)=>mem.audit(c,a,q);}
else if(base==='memory'&&path.length===1&&m==='GET')fn=(c,a)=>mem.list(c,a,q);
else if(base==='memory'&&path.length===1&&m==='POST'){scope='memory:write';status=201;fn=(c,a)=>mem.create(c,a,body);}
else if(base==='memory'&&path.length===2&&m==='GET')fn=(c,a)=>mem.get(c,a,s);
else if(base==='memory'&&path.length===2&&m==='PATCH'){scope='memory:write';fn=(c,a)=>mem.change(c,a,s,body,'update');}
else if(base==='memory'&&path.length===3&&action==='revisions'&&m==='GET')fn=(c,a)=>mem.revisions(c,a,s,q);
else if(base==='memory'&&path.length===3&&['archive','restore'].includes(action)&&m==='POST'){scope='memory:write';fn=(c,a)=>mem.change(c,a,s,body,action);}
else if(base==='agents'&&path.length===1&&m==='GET')fn=(c,a)=>agents.listAgents(c,a,q);
else if(base==='agents'&&path.length===1&&m==='POST'){scope='memory:write';status=201;fn=(c,a)=>agents.createAgent(c,a,body);}
else if(base==='agents'&&path.length===2&&m==='GET')fn=(c,a)=>agents.getAgent(c,a,s);
else if(base==='agents'&&path.length===3&&action==='key'&&m==='POST'){scope='memory:write';status=201;fn=(c,a)=>agents.issueAgentKey(c,a,s,body);}
else if(base==='agents'&&path.length===3&&action==='revoke'&&m==='POST'){scope='memory:write';fn=(c,a)=>agents.revokeAgent(c,a,s);}
else if(base==='billing'&&s==='plans'&&path.length===2&&m==='GET'){scope='billing:manage';fn=()=>billing.plans();}
else if(base==='billing'&&s==='status'&&path.length===2&&m==='GET'){scope='billing:manage';fn=(c,a)=>billing.status(c,a);}
else if(base==='billing'&&s==='checkout'&&path.length===2&&m==='POST'){scope='billing:manage';status=201;fn=(c,a)=>billing.createCheckout(c,a,body);}
else if(base==='billing'&&s==='portal'&&path.length===2&&m==='POST'){scope='billing:manage';fn=(c,a)=>billing.createPortal(c,a);}
else if(base==='agent'&&s==='bootstrap'&&path.length===2&&m==='POST'){agentAuth=true;scope='context:read';fn=(c,a)=>agents.bootstrap(c,a);}
else if(base==='agent'&&s==='change-intents'&&path.length===2&&m==='POST'){agentAuth=true;scope='change:submit';status=201;fn=(c,a)=>agents.submitIntent(c,a,body);}
else if(base==='agent'&&s==='change-intents'&&path.length===3&&m==='GET'){agentAuth=true;scope='change:read';fn=(c,a)=>agents.getIntent(c,a,action);}
else if(base==='agent'&&s==='change-intents'&&path.length===4&&extra==='validate'&&m==='POST'){agentAuth=true;scope='change:submit';fn=(c,a)=>agents.validateIntent(c,a,action);}
else if(base==='agent'&&s==='activity'&&path.length===2&&m==='GET'){agentAuth=true;scope='change:read';fn=(c,a)=>agents.activity(c,a,q);}
else if(base==='agent'&&s==='usage'&&path.length===2&&m==='GET'){agentAuth=true;scope='change:read';fn=(c,a)=>agents.agentUsage(c,a,q);}
else if(base==='agent'&&s==='mcp'&&action==='manifest'&&path.length===3&&m==='GET'){agentAuth=true;scope='context:read';fn=()=>agents.mcpManifest();}
else fail(404,'ROUTE_NOT_FOUND','Endpoint not found.');
const route='/api/v1/'+path.join('/');const runner=agentAuth?withAgentAuth:withAuth;const units=base==='agent'&&s==='bootstrap'?3:base==='agent'&&s==='change-intents'&&extra==='validate'?3:base==='context'&&s==='resolve'?2:1;const data=await runner(req,scope,fn,{request_id:id,route,method:m,units});return respond({data,request_id:id},status,id);
}catch(e){if(e instanceof ApiError)return respond({error:{code:e.code,message:e.message},request_id:id},e.status,id,e.status===429?{'Retry-After':'60'}:{});console.error('memory_api_error',{request_id:id,code:typeof e.code==='string'?e.code:'INTERNAL'});return respond({error:{code:'INTERNAL_ERROR',message:'Request failed.'},request_id:id},500,id);}}
