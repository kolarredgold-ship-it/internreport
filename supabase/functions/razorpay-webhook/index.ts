import { z } from 'npm:zod@3.25.76';
import { admin, confirmPurchase, corsHeaders, json } from '../_shared/razorpay.ts';
const schema = z.object({payload:z.object({payment:z.object({entity:z.object({order_id:z.string().max(100).optional()})}).optional(),order:z.object({entity:z.object({id:z.string().max(100).optional()})}).optional()})});
Deno.serve(async req => {
 if (req.method === 'OPTIONS') return new Response('ok',{headers:corsHeaders});
 if (req.method !== 'POST') return json(405,{error:'Use POST'});
 try {
  const parsed = schema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return json(400,{error:'Invalid event'});
  const orderId = parsed.data.payload.payment?.entity.order_id || parsed.data.payload.order?.entity.id;
  if (!orderId) return json(200,{received:true});
  const signal = AbortSignal.timeout(4200);
  const db = admin();
  const {data,error} = await db.from('payments').select('*').eq('razorpay_order_id',orderId).eq('checkout_provider','razorpay').abortSignal(signal).maybeSingle();
  if (error) return json(503,{error:'Unable to load purchase'});
  if (!data) return json(200,{received:true});
  // The event is untrusted. Only a fresh authenticated Razorpay read proves payment.
  await confirmPurchase(db,data,signal);
  return json(200,{received:true});
 } catch { return json(503,{error:'Payment verification unavailable; retry event'}); }
});
