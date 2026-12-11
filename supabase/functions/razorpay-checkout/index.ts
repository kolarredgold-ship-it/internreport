import { z } from 'npm:zod@3.25.76';
import { admin, authenticatedUser, confirmPurchase, corsHeaders, json, keyId, razorpay, CheckoutError, failure } from '../_shared/razorpay.ts';
import { expectedPaise } from '../_shared/razorpayRules.ts';
const schema = z.discriminatedUnion('action',[
 z.object({action:z.literal('create'),reportId:z.string().uuid().nullable().optional()}).strict(),
 z.object({action:z.literal('confirm'),purchaseId:z.string().uuid()}).strict(),
 z.object({action:z.literal('reconcile')}).strict()
]);
Deno.serve(async req => {
 if (req.method === 'OPTIONS') return new Response('ok',{headers:corsHeaders});
 if (req.method !== 'POST') return json(405,{error:'Use POST'});
 try {
  const userId = await authenticatedUser(req);
  const parsed = schema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return json(400,{error:'Invalid payment request',details:parsed.error.flatten()});
  const input = parsed.data;
  const db = admin();
  if (input.action === 'reconcile') {
   const {data,error} = await db.from('payments').select('*').eq('user_id',userId).eq('checkout_provider','razorpay').eq('status','pending').not('razorpay_order_id','is',null).order('created_at',{ascending:false}).limit(10);
   if (error) throw new CheckoutError(500,'Cannot load pending purchases');
   const results = await Promise.all((data || []).map(p => confirmPurchase(db,p)));
   return json(200,{results});
  }
  if (input.action === 'confirm') {
   const {data,error} = await db.from('payments').select('*').eq('id',input.purchaseId).eq('user_id',userId).eq('checkout_provider','razorpay').maybeSingle();
   if (error) throw new CheckoutError(500,'Cannot load purchase');
   if (!data) throw new CheckoutError(404,'Purchase not found');
   return json(200,await confirmPurchase(db,data));
  }
  keyId();
  const {data:purchase,error} = await db.rpc('reserve_report_checkout',{p_user_id:userId,p_report_id:input.reportId || null});
  if (error || !purchase) throw new CheckoutError(400,error?.message || 'Cannot save purchase');
  let rzpOrderId = purchase.razorpay_order_id;
  if (!rzpOrderId) {
   const {data:lease,error:leaseError} = await db.from('payments').update({order_creation_started_at:new Date().toISOString()}).eq('id',purchase.id).is('order_creation_started_at',null).is('razorpay_order_id',null).select('id').maybeSingle();
   if (leaseError) throw new CheckoutError(500,'Cannot prepare checkout');
   if (!lease) throw new CheckoutError(409,'Checkout is being prepared. Please check payment status before trying again. If this persists, contact 9738959525.');
   try {
    const order = await razorpay('orders','POST',{amount:expectedPaise(purchase.amount),currency:purchase.currency,receipt:purchase.id,notes:{purchaseId:purchase.id}});
    const {error:saveError} = await db.from('payments').update({razorpay_order_id:order.id}).eq('id',purchase.id).is('razorpay_order_id',null);
    if (saveError) throw new CheckoutError(500,'Checkout was created but could not be saved. Contact 9738959525 before retrying.');
    rzpOrderId = order.id;
   } catch(e) {
    // An ambiguous network failure must not create a second order on a retry.
    if (e instanceof CheckoutError && e.status >= 400 && e.status < 500) await db.from('payments').update({order_creation_started_at:null}).eq('id',purchase.id).is('razorpay_order_id',null);
    throw e;
   }
  }
  const result = await confirmPurchase(db,{...purchase,razorpay_order_id:rzpOrderId});
  return json(200,{...result,rzpOrderId,keyId:keyId(),amount:expectedPaise(purchase.amount),currency:purchase.currency});
 } catch(e) { return failure(e); }
});
