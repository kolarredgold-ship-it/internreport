export interface PaymentReviewFields {
  checkout_provider?: string | null;
}

export function canManuallyReviewPayment(payment: PaymentReviewFields): boolean {
  return payment.checkout_provider !== 'razorpay';
}
