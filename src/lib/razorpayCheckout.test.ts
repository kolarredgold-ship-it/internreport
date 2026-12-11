import { expect, test } from 'vitest';
import { expectedPaise, isPaidOrder, isCapturedPayment } from '../../supabase/functions/_shared/razorpayRules';
test('the saved 499 rupee purchase charges 49900 paise',()=>expect(expectedPaise(499)).toBe(49900));
test('only an exactly paid INR order unlocks the saved purchase',()=>{
 expect(isPaidOrder({status:'paid',amount:49900,amount_paid:49900,currency:'INR'},49900,'INR')).toBe(true);
 expect(isPaidOrder({status:'paid',amount:49900,amount_paid:100,currency:'INR'},49900,'INR')).toBe(false);
 expect(isPaidOrder({status:'attempted',amount:49900,amount_paid:49900,currency:'INR'},49900,'INR')).toBe(false);
 expect(isPaidOrder({status:'paid',amount:49900,amount_paid:49900,currency:'USD'},49900,'INR')).toBe(false);
});
test('manual capture must match the purchase order and total',()=>{
 expect(isCapturedPayment({status:'captured',amount:49900,currency:'INR',order_id:'order_1'},49900,'INR','order_1')).toBe(true);
 expect(isCapturedPayment({status:'authorized',amount:49900,currency:'INR',order_id:'order_1'},49900,'INR','order_1')).toBe(false);
 expect(isCapturedPayment({status:'captured',amount:49900,currency:'INR',order_id:'order_other'},49900,'INR','order_1')).toBe(false);
});
