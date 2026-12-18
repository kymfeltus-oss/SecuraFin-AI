import {db} from '../../../../lib/db.mjs';
import {applyEvent,stripeRuntime} from '../../../../lib/billing.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function POST(req){
  let event;
  try{
    const raw=await req.text();
    const signature=req.headers.get('stripe-signature');
    if(!signature)return Response.json({ok:false,error:'Missing Stripe signature.'},{status:400});
    const {stripe,webhookSecret}=stripeRuntime();
    event=stripe.webhooks.constructEvent(raw,signature,webhookSecret);
  }catch(error){return Response.json({ok:false,error:'Invalid Stripe webhook.'},{status:400});}
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','customer.subscription.created','customer.subscription.updated','customer.subscription.deleted','invoice.paid','invoice.payment_failed'].includes(event.type))return Response.json({received:true,ignored:true});
  const connection=await db().connect();
  try{const result=await applyEvent(connection,event);return Response.json(result,{status:200});}
  catch(error){console.error('stripe webhook processing failed',error?.code??'unknown');return Response.json({ok:false,error:'Webhook processing failed.'},{status:500});}
  finally{connection.release();}
}
