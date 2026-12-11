# Current tasks

- [x] Exclude Chapter IV and Bibliography from free generation and downloads for internship, project, and thesis; all three forms show only Front Matter and Chapters I-III, six direct locked-chapter requests returned 403, and 21 tests plus TypeScript checks pass.
- [x] Verify the reported NotFound.tsx argument-count diagnostic: current code and TypeScript check are clean, and the 404 page renders in the browser.

- [x] Connect dashboard ₹499 top-ups to verified Razorpay checkout: signed-in test created a pending top-up, live checkout opened, and unpaid status stayed locked; admin manual review is blocked in the UI and database policy. 18 tests and TypeScript checks pass; no charge made.

- [x] Implement report Razorpay checkout with the selected Internreport.in connection; real ₹499 checkout opens, saves its pending purchase, and reuses it on retry. Authorization, forged events, and 16 regression tests pass.
- [x] Re-check payment on 2026-12-11: signed-in test customer opened the ₹499 dialog, Razorpay Checkout loaded in production mode, the purchase saved as pending with a live order, and status check correctly reported "not confirmed yet". No charge made.
- [ ] Verify a completed real payment and its generation unlock: waits on the owner choosing to make a payment; no charge was made during checks.
- [ ] Configure Razorpay webhook delivery: owner must copy razorpay-webhook URL from More → Database → Manage → Edge functions → Copy URL and add it in Razorpay Accounts & Settings → Webhooks, with payment.captured, payment.authorized, order.paid and no Secret. The site domain path does not forward functions; use the copied function URL. Test/live each need a webhook.
- [x] Verify reported App.menuRef and NotFound.createRoot diagnostics: neither reference exists; code checks pass.
- [x] Handle DeepSeek insufficient balance gracefully, stop retries, and preserve credits on failed/partial generation; regression tests pass and function deployed.
- [x] Restore public password recovery while keeping existing profiles; browser and authorization tests pass.
- [x] Restore saved practice questions through protected access; real student received 20 saved questions without paid AI calls.
- [x] Check current DeepSeek availability: deployed generation returned content successfully.
- [ ] Verify delivery and use of a real password reset email: waits on the account owner's inbox. Request and update flow tested with mocked email/session responses.
- [x] Make free generation limits server-enforced: one credit per report claimed before any AI call, refunded only when nothing was delivered, and the browser can no longer change its own generations-used number. Verified with a signed-in test customer (24 tests pass, real UI generation delivered a chapter and consumed exactly one credit, second report refused with 403).
