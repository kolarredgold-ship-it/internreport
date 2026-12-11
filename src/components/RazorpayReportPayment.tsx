import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { loadRazorpay, paymentRequest, type CheckoutPurchase } from '@/lib/razorpayCheckout';
import { CreditCard, Loader2 } from 'lucide-react';
interface Props { isOpen:boolean; onClose:()=>void; reportId?:string|null; onSuccess:()=>void; }
export default function RazorpayReportPayment({isOpen,onClose,reportId,onSuccess}:Props) {
 const [busy,setBusy] = useState(false);
 const [message,setMessage] = useState('');
 const [purchase,setPurchase] = useState<CheckoutPurchase|null>(null);
 const verifying = useRef(false);
 useEffect(()=>{ if (isOpen) {setMessage('');setPurchase(null);} },[isOpen,reportId]);
 const confirm = async (id:string) => {
  if (verifying.current) return;
  verifying.current = true; setBusy(true);
  try {
   const result = await paymentRequest({action:'confirm',purchaseId:id});
   if (result.status === 'verified') {onSuccess();}
   else setMessage('Payment is not confirmed yet. If you paid, check payment status again. Your purchase is saved.');
  } catch(e) {setMessage(e instanceof Error ? e.message : 'Unable to verify payment');}
  finally {verifying.current=false;setBusy(false);}
 };
 const pay = async () => {
  setBusy(true);setMessage('');
  try {
   const order:CheckoutPurchase = await paymentRequest({action:'create',reportId:reportId || null});
   setPurchase(order);
   if (order.status === 'verified') {onSuccess();return;}
   await loadRazorpay();
   const checkout = new (window as any).Razorpay({key:order.keyId,order_id:order.rzpOrderId,amount:order.amount,currency:order.currency,name:'InternReport.in',description:'3 report generations',handler:()=>void confirm(order.purchaseId),modal:{ondismiss:()=>void confirm(order.purchaseId)}});
   checkout.on('payment.failed',(event:any)=>{setMessage(event.error?.description || 'Payment failed. Your purchase remains pending.');setBusy(false);});
   checkout.open();
  } catch(e) {setMessage(e instanceof Error ? e.message : 'Unable to open checkout');}
  finally {setBusy(false);}
 };
 return <Dialog open={isOpen} onOpenChange={open=>{if(!open && !busy) onClose();}}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Pay securely with Razorpay</DialogTitle><DialogDescription>₹499 for 3 report generations. Access unlocks after payment verification.</DialogDescription></DialogHeader>
 <div className="rounded-lg border border-border bg-muted/40 p-4 space-y-2 text-sm"><p className="font-semibold">Please check the demo data before payment.</p><p>The amount paid is non-refundable.</p><p><a href="/?demo=true" target="_blank" rel="noreferrer" className="text-primary underline">View demo</a> · <a href="/terms" target="_blank" rel="noreferrer" className="text-primary underline">Terms &amp; Conditions</a></p><p>After payment, send the payment screenshot on WhatsApp to <a className="text-primary underline" href="https://wa.me/919738959525" target="_blank" rel="noreferrer">9738959525</a>.</p></div>
 {message && <p role="status" className="text-sm text-foreground">{message}</p>}
 <Button onClick={pay} disabled={busy} className="w-full">{busy ? <Loader2 className="w-4 h-4 animate-spin"/> : <CreditCard className="w-4 h-4"/>}Pay ₹499 with Razorpay</Button>
 {purchase && <Button variant="outline" onClick={()=>void confirm(purchase.purchaseId)} disabled={busy}>Check payment status</Button>}
 </DialogContent></Dialog>;
}
