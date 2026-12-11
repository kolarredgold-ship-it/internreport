import { describe, expect, test } from 'vitest';
import { canManuallyReviewPayment } from './paymentReview';

describe('manual payment review', () => {
  test('a Razorpay payment cannot be manually approved or rejected', () => {
    expect(canManuallyReviewPayment({ checkout_provider: 'razorpay' })).toBe(false);
  });

  test('a manual payment remains eligible for admin review', () => {
    expect(canManuallyReviewPayment({ checkout_provider: null })).toBe(true);
  });
});
