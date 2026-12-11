import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.120.0/cors';
import { expectedPaise, isPaidOrder, isCapturedPayment } from './razorpayRules.ts';
export { corsHeaders };
export const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {status, headers:{...corsHeaders,'Content-Type':'application/json'}});
export class CheckoutError extends Error { constructor(public status: number, message: string) { super(message); } }
export const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {auth:{persistSession:false,autoRefreshToken:false}});
export function keyId() {
  const id = Deno.env.get('RAZORPAY_CONNECTION_KEY_ID');
  if (!id || !Deno.env.get('RAZORPAY_CONNECTION_KEY') || !Deno.env.get('LOVABLE_API_KEY')) throw new CheckoutError(503,'Payments are not set up yet');
  return id;
}
export async function razorpay(path: string, method = 'GET', body?: unknown, signal?: AbortSignal) {
  keyId();
  const response = await fetch(`https://connector-gateway.lovable.dev/razorpay/${path}`, {method,headers:{Authorization:`Bearer ${Deno.env.get('LOVABLE_API_KEY')}`,'X-Connection-Api-Key':Deno.env.get('RAZORPAY_CONNECTION_KEY')!,'Content-Type':'application/json'}, ...(body ? {body:JSON.stringify(body)} : {}),signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(3500)]) : AbortSignal.timeout(3500)});
  if (!response.ok) {
    const details = await response.text();
    console.error(`Razorpay failed [${response.status}]: ${details}`);
    throw new CheckoutError(response.status, `Razorpay [${response.status}]: ${details}`);
  }
  return response.json();
}
export async function authenticatedUser(req: Request) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /,'');
  if (!token) throw new CheckoutError(401,'Please sign in to pay');
  const client = createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{auth:{persistSession:false}});
  const {data,error} = await client.auth.getClaims(token);
  if (error || !data?.claims?.sub) throw new CheckoutError(401,'Please sign in again');
  return data.claims.sub as string;
}
export async function confirmPurchase(db: ReturnType<typeof admin>, purchase: any, signal?: AbortSignal) {
  if (purchase.status === 'verified') return {status:'verified',purchaseId:purchase.id};
  if (!purchase.razorpay_order_id) return {status:'pending',purchaseId:purchase.id};
  const amount = expectedPaise(purchase.amount);
  const order = await razorpay(`orders/${purchase.razorpay_order_id}`, 'GET', undefined, signal);
  let paid = isPaidOrder(order,amount,purchase.currency);
  let paymentId: string | undefined;
  if (paid) {
    const payments = await razorpay(`orders/${purchase.razorpay_order_id}/payments`, 'GET', undefined, signal);
    paymentId = payments.items?.find((p: any) => isCapturedPayment(p,amount,purchase.currency,purchase.razorpay_order_id))?.id;
  }
  if (!paid && order.status === 'attempted') {
    const payments = await razorpay(`orders/${purchase.razorpay_order_id}/payments`, 'GET', undefined, signal);
    const authorized = payments.items?.find((p: any) => p.status === 'authorized' && p.amount === amount && p.currency === purchase.currency && p.order_id === purchase.razorpay_order_id);
    if (authorized) {
      const captured = await razorpay(`payments/${authorized.id}/capture`,'POST',{amount,currency:purchase.currency}, signal);
      paid = isCapturedPayment(captured,amount,purchase.currency,purchase.razorpay_order_id);
      if (paid) paymentId = captured.id;
    }
  }
  if (!paid) return {status:'pending',purchaseId:purchase.id};
  const {error} = await db.from('payments').update({status:'verified',verified_at:new Date().toISOString(),...(paymentId ? {razorpay_payment_id:paymentId} : {})}).eq('id',purchase.id).eq('status','pending').eq('checkout_provider','razorpay').abortSignal(signal || AbortSignal.timeout(3500));
  if (error) throw new CheckoutError(500,'Payment received, but saving verification failed. Please check again.');
  // A verified topup row itself grants three generations. No counter increment means retries cannot grant twice.
  return {status:'verified',purchaseId:purchase.id};
}
export const failure = (error: unknown) => json(error instanceof CheckoutError ? error.status : 500, {error:error instanceof Error ? error.message : 'Payment request failed'});
