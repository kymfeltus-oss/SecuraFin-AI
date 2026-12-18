import Stripe from 'stripe';
import {fail,fields,str} from './core.mjs';

let stripeClient;

export const BILLING_PLANS={
  developer:{priceEnv:'STRIPE_PRICE_DEVELOPER',mode:'subscription'},
  pro:{priceEnv:'STRIPE_PRICE_PRO',mode:'subscription'},
  business:{priceEnv:'STRIPE_PRICE_BUSINESS',mode:'subscription'},
  founding:{priceEnv:'STRIPE_PRICE_FOUNDING',mode:'payment'}
};

function env(name){const value=process.env[name]?.trim();if(!value)fail(503,'BILLING_NOT_CONFIGURED',`${name} is not configured.`);return value;}
function url(name){const value=env(name);let parsed;try{parsed=new URL(value);}catch{fail(503,'BILLING_NOT_CONFIGURED',`${name} must be a valid HTTPS URL.`);}if(parsed.protocol!=='https:')fail(503,'BILLING_NOT_CONFIGURED',`${name} must use HTTPS in live mode.`);return value;}

export function stripeRuntime(){
  if((process.env.STRIPE_MODE??'').trim().toLowerCase()!=='live')fail(503,'BILLING_NOT_LIVE','Stripe billing is disabled until STRIPE_MODE=live.');
  const secret=env('STRIPE_SECRET_KEY');
  if(!secret.startsWith('sk_live_'))fail(503,'BILLING_NOT_LIVE','A live Stripe secret key is required.');
  const webhookSecret=env('STRIPE_WEBHOOK_SECRET');
  if(!webhookSecret.startsWith('whsec_'))fail(503,'BILLING_NOT_LIVE','A live Stripe webhook secret is required.');
  const plans={};
  for(const [name,definition] of Object.entries(BILLING_PLANS))plans[name]={...definition,priceId:env(definition.priceEnv)};
  const runtime={webhookSecret,plans,successUrl:url('STRIPE_SUCCESS_URL'),cancelUrl:url('STRIPE_CANCEL_URL'),portalReturnUrl:url('STRIPE_PORTAL_RETURN_URL')};
  if(!stripeClient)stripeClient=new Stripe(secret);
  return {stripe:stripeClient,...runtime};
}

function input(body){
  fields(body,['plan','email']);
  const plan=str(body.plan,'plan',40).toLowerCase();
  if(!Object.hasOwn(BILLING_PLANS,plan))fail(400,'INVALID_PLAN','plan must be developer, pro, business or founding.');
  const email=str(body.email,'email',254).toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail(400,'INVALID_EMAIL','A valid billing email is required.');
  return {plan,email};
}

export function plans(){
  const {plans:configured}=stripeRuntime();
  return {mode:'live',plans:Object.fromEntries(Object.entries(configured).map(([name,plan])=>[name,{mode:plan.mode,price_id:plan.priceId}]))};
}

export async function createCheckout(c,a,body){
  const value=input(body);const {stripe,plans:configured,successUrl,cancelUrl}=stripeRuntime();const selected=configured[value.plan];
  let customer=(await c.query('SELECT stripe_customer_id,email FROM sf_mem.billing_customers WHERE tenant_id=$1 AND project_id=$2',[a.tenant_id,a.project_id])).rows[0];
  if(customer){if(customer.email!==value.email)await stripe.customers.update(customer.stripe_customer_id,{email:value.email});}
  else{
    const created=await stripe.customers.create({email:value.email,metadata:{tenant_id:String(a.tenant_id),project_id:String(a.project_id)}});
    customer={stripe_customer_id:created.id,email:value.email};
    await c.query('INSERT INTO sf_mem.billing_customers(tenant_id,project_id,stripe_customer_id,email) VALUES($1,$2,$3,$4)',[a.tenant_id,a.project_id,customer.stripe_customer_id,value.email]);
  }
  const metadata={tenant_id:String(a.tenant_id),project_id:String(a.project_id),plan:value.plan,price_id:selected.priceId};
  const params={
    mode:selected.mode,
    line_items:[{price:selected.priceId,quantity:1}],
    customer:customer.stripe_customer_id,
    success_url:successUrl,
    cancel_url:cancelUrl,
    client_reference_id:String(a.project_id),
    metadata,
    allow_promotion_codes:true
  };
  if(selected.mode==='subscription')params.subscription_data={metadata};
  else params.payment_intent_data={metadata};
  const session=await stripe.checkout.sessions.create(params);
  return {session_id:session.id,url:session.url,plan:value.plan,mode:selected.mode};
}

export async function createPortal(c,a){
  const {stripe,portalReturnUrl}=stripeRuntime();const customer=(await c.query('SELECT stripe_customer_id FROM sf_mem.billing_customers WHERE tenant_id=$1 AND project_id=$2',[a.tenant_id,a.project_id])).rows[0];
  if(!customer)fail(404,'BILLING_CUSTOMER_NOT_FOUND','No Stripe customer exists for this project.');
  const session=await stripe.billingPortal.sessions.create({customer:customer.stripe_customer_id,return_url:portalReturnUrl});
  return {url:session.url};
}

export async function status(c,a){
  const {rows}=await c.query(`SELECT c.stripe_customer_id,c.email,e.plan,e.status,e.active,e.stripe_subscription_id,e.updated_at,s.price_id,s.cancel_at_period_end,s.current_period_end FROM sf_mem.billing_customers c LEFT JOIN sf_mem.billing_entitlements e ON e.tenant_id=c.tenant_id AND e.project_id=c.project_id LEFT JOIN sf_mem.billing_subscriptions s ON s.stripe_subscription_id=e.stripe_subscription_id WHERE c.tenant_id=$1 AND c.project_id=$2 ORDER BY s.updated_at DESC NULLS LAST LIMIT 1`,[a.tenant_id,a.project_id]);
  return {billing:rows[0]??null};
}

function unix(value){return Number.isFinite(Number(value))?new Date(Number(value)*1000).toISOString():null;}
function id(value){return typeof value==='string'?value:value?.id??null;}

export function normalizeEvent(event){
  const object=event.data?.object??{};const metadata=object.metadata??{};const type=event.type;
  const customerId=id(object.customer);let subscriptionId=id(object.subscription);let priceId=metadata.price_id??null;let plan=metadata.plan??null;let status=object.status??null;let cancelAtPeriodEnd=Boolean(object.cancel_at_period_end);let periodStart=unix(object.current_period_start);let periodEnd=unix(object.current_period_end);
  if(type.startsWith('customer.subscription.')){subscriptionId=id(object);priceId=priceId??object.items?.data?.[0]?.price?.id??null;}
  if(type.startsWith('invoice.')){subscriptionId=id(object.subscription);status=type==='invoice.payment_failed'?'past_due':'active';}
  if(type.startsWith('checkout.session.')){subscriptionId=id(object.subscription);status=type==='checkout.session.async_payment_failed'?'incomplete':'active';}
  return {eventId:event.id,eventType:type,payload:event,tenantId:metadata.tenant_id??null,projectId:metadata.project_id??null,customerId,email:object.customer_email??null,subscriptionId,priceId,plan,status,cancelAtPeriodEnd,periodStart,periodEnd};
}

export async function applyEvent(c,event){
  const value=normalizeEvent(event);const result=await c.query('SELECT sf_mem.apply_billing_event($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) AS processed',[value.eventId,value.eventType,value.payload,value.tenantId,value.projectId,value.customerId,value.email,value.subscriptionId,value.priceId,value.plan,value.status,value.cancelAtPeriodEnd,value.periodStart,value.periodEnd]);
  return {received:true,processed:result.rows[0]?.processed===true,event_id:value.eventId};
}
