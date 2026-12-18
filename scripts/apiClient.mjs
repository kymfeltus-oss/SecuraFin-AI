import {fileURLToPath} from 'node:url';

const DEFAULT_BASE_URL='https://api.securafinai.com/api/v1';

function required(value,name){
  if(typeof value!=='string'||!value.trim())throw new Error(`${name} is required.`);
  return value.trim();
}

function projectToken(projectKey,legacyKey){
  if(projectKey){
    const value=required(projectKey,'SECURAFIN_PROJECT_KEY');
    if(!value.startsWith('sfmem_'))throw new Error('SECURAFIN_PROJECT_KEY must start with sfmem_.');
    return value;
  }
  return required(legacyKey,'SECURAFIN_PROJECT_KEY or API_KEY');
}

function agentToken(value){
  const token=required(value,'SECURAFIN_AGENT_KEY');
  if(!token.startsWith('sfagt_'))throw new Error('SECURAFIN_AGENT_KEY must start with sfagt_.');
  return token;
}

function apiRoot(value){
  const base=(value||DEFAULT_BASE_URL).trim().replace(/\/+$/,'');
  return base.endsWith('/api/v1')?base:`${base}/api/v1`;
}

function queryString(query){
  if(!query||typeof query!=='object')return '';
  const params=new URLSearchParams();
  for(const [key,value] of Object.entries(query)){
    if(value===undefined||value===null||value==='')continue;
    params.set(key,String(value));
  }
  const encoded=params.toString();
  return encoded?`?${encoded}`:'';
}

export function createApiClient({
  baseUrl=process.env.SECURAFIN_BASE_URL||process.env.API_BASE_URL,
  apiKey=process.env.API_KEY,
  projectKey=process.env.SECURAFIN_PROJECT_KEY,
  agentKey=process.env.SECURAFIN_AGENT_KEY
}={}){
  const root=apiRoot(baseUrl);
  const project=()=>projectToken(projectKey,apiKey);
  const agent=()=>agentToken(agentKey);

  async function request(path,{auth='project',method='GET',body,query}={}){
    const bearer=auth==='agent'?agent():project();
    const response=await fetch(`${root}${path}${queryString(query)}`,{
      method,
      headers:{Authorization:`Bearer ${bearer}`,'Content-Type':'application/json'},
      ...(body===undefined?{}:{body:JSON.stringify(body)})
    });
    const responseText=await response.text();
    if(!response.ok){
      const error=new Error(`API request failed with HTTP ${response.status}: ${responseText}`);
      error.status=response.status;
      error.body=responseText;
      throw error;
    }
    if(!responseText)return null;
    try{return JSON.parse(responseText);}catch{return responseText;}
  }

  return {
    getContext:()=>request('/context'),
    resolveContext:payload=>request('/context/resolve',{method:'POST',body:payload}),
    getTaxonomy:()=>request('/taxonomy'),
    listMemory:query=>request('/memory',{query}),
    createMemory:payload=>request('/memory',{method:'POST',body:payload}),
    getMemory:slug=>request(`/memory/${encodeURIComponent(required(slug,'slug'))}`),
    updateMemory:(slug,payload)=>request(`/memory/${encodeURIComponent(required(slug,'slug'))}`,{method:'PATCH',body:payload}),
    getRevisions:slug=>request(`/memory/${encodeURIComponent(required(slug,'slug'))}/revisions`),
    archiveMemory:(slug,payload={})=>request(`/memory/${encodeURIComponent(required(slug,'slug'))}/archive`,{method:'POST',body:payload}),
    restoreMemory:(slug,payload={})=>request(`/memory/${encodeURIComponent(required(slug,'slug'))}/restore`,{method:'POST',body:payload}),
    listAgents:()=>request('/agents'),
    registerAgent:payload=>request('/agents',{method:'POST',body:payload}),
    getAgent:id=>request(`/agents/${encodeURIComponent(required(id,'id'))}`),
    issueAgentKey:(id,payload)=>request(`/agents/${encodeURIComponent(required(id,'id'))}/key`,{method:'POST',body:payload}),
    revokeAgent:(id,payload)=>request(`/agents/${encodeURIComponent(required(id,'id'))}/revoke`,{method:'POST',body:payload}),
    getAudit:query=>request('/audit',{query}),
    getUsage:query=>request('/usage',{query}),
    bootstrapAgent:payload=>request('/agent/bootstrap',{auth:'agent',method:'POST',body:payload}),
    submitChangeIntent:payload=>request('/agent/change-intents',{auth:'agent',method:'POST',body:payload}),
    getChangeIntent:id=>request(`/agent/change-intents/${encodeURIComponent(required(id,'id'))}`,{auth:'agent'}),
    validateChangeIntent:(id,payload)=>request(`/agent/change-intents/${encodeURIComponent(required(id,'id'))}/validate`,{auth:'agent',method:'POST',body:payload}),
    getAgentActivity:query=>request('/agent/activity',{auth:'agent',query}),
    getAgentUsage:query=>request('/agent/usage',{auth:'agent',query}),
    getBillingPlans:()=>request('/billing/plans'),
    getBillingStatus:()=>request('/billing/status'),
    createBillingCheckout:payload=>request('/billing/checkout',{method:'POST',body:payload}),
    createBillingPortal:()=>request('/billing/portal',{method:'POST',body:{}}),
    getMcpManifest:()=>request('/agent/mcp/manifest',{auth:'agent'})
  };
}

export default createApiClient;

function parseJson(value,label){
  try{return JSON.parse(value);}catch{throw new Error(`${label} must be valid JSON.`);}
}

function usage(){
  console.error(`Usage: node scripts/apiClient.mjs <method> [arguments]

Methods:
  context | getContext
  resolveContext <payload-json>
  taxonomy | getTaxonomy
  memory | listMemory [query-json]
  createMemory | create-memory <payload-json>
  getMemory | get-memory <slug>
  updateMemory | update-memory <slug> <payload-json>
  revisions | getRevisions <slug>
  archiveMemory | archive-memory <slug> <payload-json>
  restoreMemory | restore-memory <slug> <payload-json>
  listAgents
  registerAgent <payload-json>
  getAgent <id>
  issueAgentKey <id> <payload-json>
  revokeAgent <id> <payload-json>
  audit | getAudit [query-json]
  usage | getUsage [query-json]
  bootstrapAgent <payload-json>
  submitChangeIntent <payload-json>
  getChangeIntent <id>
  validateChangeIntent <id> <payload-json>
  getAgentActivity [query-json]
  getAgentUsage [query-json]
  billingPlans
  billingStatus
  billingCheckout <payload-json>
  billingPortal
  getMcpManifest`);
}

async function runCli(){
  const [command,...args]=process.argv.slice(2);
  if(!command){usage();process.exitCode=1;return;}
  const client=createApiClient();
  const jsonArg=(index,label)=>parseJson(args[index],label);
  const queryArg=(index)=>args[index]?parseJson(args[index],'query'):undefined;
  const methods={
    context:()=>client.getContext(),
    getContext:()=>client.getContext(),
    resolveContext:()=>client.resolveContext(jsonArg(0,'payload')),
    taxonomy:()=>client.getTaxonomy(),
    getTaxonomy:()=>client.getTaxonomy(),
    memory:()=>client.listMemory(queryArg(0)),
    listMemory:()=>client.listMemory(queryArg(0)),
    createMemory:()=>client.createMemory(jsonArg(0,'payload')),
    'create-memory':()=>client.createMemory(jsonArg(0,'payload')),
    getMemory:()=>client.getMemory(args[0]),
    'get-memory':()=>client.getMemory(args[0]),
    updateMemory:()=>client.updateMemory(args[0],jsonArg(1,'payload')),
    'update-memory':()=>client.updateMemory(args[0],jsonArg(1,'payload')),
    revisions:()=>client.getRevisions(args[0]),
    getRevisions:()=>client.getRevisions(args[0]),
    'get-revisions':()=>client.getRevisions(args[0]),
    archiveMemory:()=>client.archiveMemory(args[0],args[1]?jsonArg(1,'payload'):{}),
    'archive-memory':()=>client.archiveMemory(args[0],args[1]?jsonArg(1,'payload'):{}),
    restoreMemory:()=>client.restoreMemory(args[0],args[1]?jsonArg(1,'payload'):{}),
    'restore-memory':()=>client.restoreMemory(args[0],args[1]?jsonArg(1,'payload'):{}),
    listAgents:()=>client.listAgents(),
    registerAgent:()=>client.registerAgent(jsonArg(0,'payload')),
    getAgent:()=>client.getAgent(args[0]),
    issueAgentKey:()=>client.issueAgentKey(args[0],jsonArg(1,'payload')),
    revokeAgent:()=>client.revokeAgent(args[0],jsonArg(1,'payload')),
    audit:()=>client.getAudit(queryArg(0)),
    getAudit:()=>client.getAudit(queryArg(0)),
    usage:()=>client.getUsage(queryArg(0)),
    getUsage:()=>client.getUsage(queryArg(0)),
    bootstrapAgent:()=>client.bootstrapAgent(jsonArg(0,'payload')),
    submitChangeIntent:()=>client.submitChangeIntent(jsonArg(0,'payload')),
    getChangeIntent:()=>client.getChangeIntent(args[0]),
    validateChangeIntent:()=>client.validateChangeIntent(args[0],jsonArg(1,'payload')),
    getAgentActivity:()=>client.getAgentActivity(queryArg(0)),
    getAgentUsage:()=>client.getAgentUsage(queryArg(0)),
    billingPlans:()=>client.getBillingPlans(),
    billingStatus:()=>client.getBillingStatus(),
    billingCheckout:()=>client.createBillingCheckout(jsonArg(0,'payload')),
    billingPortal:()=>client.createBillingPortal(),
    getMcpManifest:()=>client.getMcpManifest()
  };
  if(!methods[command]){usage();process.exitCode=1;return;}
  const result=await methods[command]();
  console.log(typeof result==='string'?result:JSON.stringify(result,null,2));
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  runCli().catch(error=>{
    console.error(error.message);
    process.exitCode=1;
  });
}
