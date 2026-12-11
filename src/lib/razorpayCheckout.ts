import { supabase } from '@/integrations/supabase/client';
export interface CheckoutPurchase { purchaseId:string; rzpOrderId:string; keyId:string; amount:number; currency:string; status:'pending'|'verified' }
export async function paymentRequest(body: Record<string, unknown>) {
 const {data,error} = await supabase.functions.invoke('razorpay-checkout',{body});
 if (error) {
  let message = error.message;
  if (error.context instanceof Response) {
   const text = await error.context.text();
   try {message = JSON.parse(text).error || text;} catch {message = text || message;}
  }
  throw new Error(message);
 }
 return data;
}
let scriptPromise: Promise<void> | undefined;
export function loadRazorpay(): Promise<void> {
 if ((window as any).Razorpay) return Promise.resolve();
 if (!scriptPromise) scriptPromise = new Promise((resolve,reject)=>{
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.onload = () => resolve();
  script.onerror = () => { script.remove(); scriptPromise = undefined; reject(new Error('Unable to load Razorpay. Check your connection and try again.')); };
  document.head.appendChild(script);
 });
 return scriptPromise;
}
