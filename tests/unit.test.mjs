import test from 'node:test';import assert from 'node:assert/strict';
import {newKey,newAgentKey,digest,bearer,bearerAgent,need,createInput,updateInput,transitionInput,resolveInput,assertChange,page,readJson,content,tags,state,importance,agentCreateInput,agentKeyInput,changeIntentInput,decideValidation,fingerprint} from '../lib/core.mjs';
import {plans} from '../lib/billing.mjs';
const record={slug:'architecture',kind:'architecture',title:'Approved architecture',content:{framework:'Next.js'},reason:'initial approval'};
const error=(fn,code)=>assert.throws(fn,e=>e.code===code);
test('project and agent keys are random, hashed and prefix-scoped',()=>{const k=newKey(),a=newAgentKey();assert.notEqual(k,newKey());assert.notEqual(a,newAgentKey());assert.equal(bearer(`Bearer ${k}`),digest(k));assert.equal(bearerAgent(`Bearer ${a}`),digest(a));error(()=>bearer(`Bearer ${a}`),'UNAUTHORIZED');error(()=>bearerAgent(`Bearer ${k}`),'UNAUTHORIZED');});
test('least-privilege scopes',()=>{need({scopes:['memory:read']},'memory:read');error(()=>need({scopes:['memory:read']},'memory:write'),'FORBIDDEN');need({scopes:['context:read']},'context:read');});
test('valid create defaults to draft intelligence metadata',()=>assert.deepEqual(createInput(record),{...record,source:null,tags:[],approval_state:'draft',importance:3,agent_visible:true}));
test('create accepts approved tagged prioritized agent memory',()=>{const v=createInput({...record,tags:['core','nextjs','core'],approval_state:'approved',importance:5,agent_visible:false});assert.deepEqual(v.tags,['core','nextjs']);assert.equal(v.approval_state,'approved');assert.equal(v.importance,5);assert.equal(v.agent_visible,false);});
test('reject tenant spoofing and arbitrary kinds',()=>{error(()=>createInput({...record,tenant_id:'other'}),'UNKNOWN_FIELD');error(()=>createInput({...record,kind:'unknown'}),'INVALID_KIND');});
test('secret field prevention, recursive and case-insensitive',()=>error(()=>createInput({...record,content:{nested:[{API_KEY:'x'}]}}),'SECRET_FIELD'));
test('limit content and depth',()=>{error(()=>content({x:'a'.repeat(49000)}),'CONTENT_TOO_LARGE');let x={};for(let i=0;i<22;i++)x={x};error(()=>content(x),'INVALID_CONTENT');});
test('tags, state and importance are bounded',()=>{assert.deepEqual(tags(['b','a','a']),['a','b']);error(()=>tags(['UPPER']),'INVALID_TAG');assert.equal(state('approved'),'approved');error(()=>state('pending'),'INVALID_APPROVAL_STATE');assert.equal(importance(5),5);error(()=>importance(6),'INVALID_IMPORTANCE');});
test('updates support intelligence metadata',()=>{const v=updateInput({expected_version:1,reason:'approve',approval_state:'approved',importance:5,tags:['core']});assert.equal(v.approval_state,'approved');assert.equal(v.importance,5);assert.deepEqual(v.tags,['core']);});
test('required version and update field',()=>{error(()=>updateInput({reason:'x',title:'y'}),'INVALID_VERSION');error(()=>updateInput({expected_version:1,reason:'x'}),'EMPTY_CHANGE');assert.equal(updateInput({expected_version:1,reason:'x',title:'y'}).title,'y');});
test('resolve defaults to approved agent-safe context',()=>assert.deepEqual(resolveInput({}),{query:null,kinds:[],tags:[],approval_states:['approved'],max_records:25,min_importance:1}));
test('resolve validates structured filters',()=>{const v=resolveInput({query:'authentication',kinds:['architecture'],tags:['security'],approval_states:['approved','draft'],max_records:10,min_importance:4});assert.equal(v.max_records,10);error(()=>resolveInput({approval_states:['pending']}),'INVALID_APPROVAL_STATE');error(()=>resolveInput({max_records:101}),'INVALID_LIMIT');});
test('agent registration creates bounded context and least privilege policy',()=>{const v=agentCreateInput({name:'Codex',provider:'openai',allowed_kinds:['architecture','business_rule'],min_importance:3,max_context_records:40,key_scopes:['context:read','change:submit'],expires_days:30});assert.deepEqual(v.allowed_kinds,['architecture','business_rule']);assert.equal(v.min_importance,3);assert.equal(v.max_context_records,40);assert.deepEqual(v.key_scopes,['context:read','change:submit']);});
test('agent registration rejects unsupported kinds and scopes',()=>{error(()=>agentCreateInput({name:'x',provider:'x',allowed_kinds:['unknown']}),'INVALID_KIND');error(()=>agentCreateInput({name:'x',provider:'x',key_scopes:['root']}),'INVALID_SCOPE');});
test('agent key input is bounded',()=>{assert.deepEqual(agentKeyInput({scopes:['context:read'],expires_days:7}).scopes,['context:read']);error(()=>agentKeyInput({expires_days:0}),'INVALID_EXPIRY');});
test('change intent validates deterministic shape',()=>{const f='a'.repeat(64);const v=changeIntentInput({title:'Auth change',summary:'Replace session handling',context_fingerprint:f,changes:[{component:'auth',action:'replace',description:'Replace auth session handling',memory_refs:['authentication'],tags:['security']}],acknowledged_protections:['authentication']});assert.equal(v.changes[0].action,'replace');assert.equal(v.context_fingerprint,f);assert.deepEqual(v.acknowledged_protections,['authentication']);});
test('change intent rejects invalid actions and fingerprints',()=>{const base={title:'x',summary:'y',context_fingerprint:'a'.repeat(64),changes:[{component:'auth',action:'hack',description:'x'}]};error(()=>changeIntentInput(base),'INVALID_ACTION');error(()=>fingerprint('bad'),'INVALID_FINGERPRINT');});
test('validation decision blocks stale or unacknowledged protected changes',()=>{assert.equal(decideValidation({stale_context:true}),'blocked');assert.equal(decideValidation({unacknowledged_protections:['auth']}),'blocked');assert.equal(decideValidation({protected_changes:['auth']}),'review_required');assert.equal(decideValidation({sensitive_destructive:true}),'review_required');assert.equal(decideValidation({}),'allowed');});
test('conflicts, archive and restore rules',()=>{error(()=>assertChange({version:2,status:'active'},1,'update'),'VERSION_CONFLICT');error(()=>assertChange({version:1,status:'archived'},1,'update'),'INVALID_STATE');assertChange({version:1,status:'archived'},1,'restore');error(()=>assertChange({version:100,status:'active'},100,'update'),'REVISION_LIMIT');});
test('transition rejects extra fields',()=>error(()=>transitionInput({expected_version:1,reason:'x',status:'active'}),'UNKNOWN_FIELD'));
test('bounded pagination',()=>{assert.equal(page(new URLSearchParams()),25);error(()=>page(new URLSearchParams('limit=101')),'INVALID_LIMIT');error(()=>page(new URLSearchParams('limit=0')),'INVALID_LIMIT');});
test('body parsing rejects oversized, non-json and malformed payloads',async()=>{const req=(body,type='application/json')=>new Request('http://localhost',{method:'POST',headers:{'content-type':type},body});assert.deepEqual(await readJson(req('{"x":1}')),{x:1});await assert.rejects(readJson(req('x')),e=>e.code==='INVALID_JSON');await assert.rejects(readJson(req('{}','text/plain')),e=>e.code==='UNSUPPORTED_MEDIA_TYPE');await assert.rejects(readJson(req('x'.repeat(66000))),e=>e.code==='BODY_TOO_LARGE');});
test('billing is live-only and requires all production Stripe settings',()=>{
  const names=['STRIPE_MODE','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','STRIPE_PRICE_DEVELOPER','STRIPE_PRICE_PRO','STRIPE_PRICE_BUSINESS','STRIPE_PRICE_FOUNDING','STRIPE_SUCCESS_URL','STRIPE_CANCEL_URL','STRIPE_PORTAL_RETURN_URL'];
  const saved=Object.fromEntries(names.map(name=>[name,process.env[name]]));
  try{
    process.env.STRIPE_MODE='test';
    assert.throws(()=>plans(),error=>error.code==='BILLING_NOT_LIVE');
    process.env.STRIPE_MODE='live';
    process.env.STRIPE_SECRET_KEY='sk_live_unit_test';
    process.env.STRIPE_WEBHOOK_SECRET='whsec_unit_test';
    process.env.STRIPE_PRICE_DEVELOPER='price_developer';
    process.env.STRIPE_PRICE_PRO='price_pro';
    process.env.STRIPE_PRICE_BUSINESS='price_business';
    process.env.STRIPE_PRICE_FOUNDING='price_founding';
    process.env.STRIPE_SUCCESS_URL='https://example.com/billing/success';
    process.env.STRIPE_CANCEL_URL='https://example.com/billing/cancel';
    process.env.STRIPE_PORTAL_RETURN_URL='https://example.com/billing';
    assert.deepEqual(plans(),{mode:'live',plans:{
      developer:{mode:'subscription',price_id:'price_developer'},
      pro:{mode:'subscription',price_id:'price_pro'},
      business:{mode:'subscription',price_id:'price_business'},
      founding:{mode:'payment',price_id:'price_founding'}
    }});
  } finally {
    for(const name of names){if(saved[name]===undefined)delete process.env[name];else process.env[name]=saved[name];}
  }
});
