export const expectedPaise = (amountRupees: number) => {
  const amount = Math.round(amountRupees * 100);
  if (!Number.isSafeInteger(amount) || amount < 100) throw new Error('Invalid saved purchase amount');
  return amount;
};
export function isPaidOrder(order: { status?: string; amount_paid?: number; amount?: number; currency?: string }, amount: number, currency: string) {
  return order.status === 'paid' && order.amount_paid === amount && order.amount === amount && order.currency === currency;
}
export function isCapturedPayment(payment: { status?: string; amount?: number; currency?: string; order_id?: string }, amount: number, currency: string, orderId: string) {
  return payment.status === 'captured' && payment.amount === amount && payment.currency === currency && payment.order_id === orderId;
}
