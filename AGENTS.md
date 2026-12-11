# Project rules

- Password recovery uses public forgot/reset routes and the existing auth client; it must not change profiles or accept ordinary sign-in sessions as recovery links.
- Student flashcards use the bounded get_practice_questions function, not direct question-bank reads; empty topics never implicitly generate paid AI questions.
- DeepSeek billing failures return a structured unavailable response and stop retries; a report keeps its generation credit once the server has delivered content for it, and a report that received nothing is refunded automatically.
- Generation credits are claimed and refunded only by the database (claim_report_generation_credit / refund_report_generation_credit, one credit per report); the browser must never write generations_used or a report's credit columns.
- Report generation uses only DeepSeek, preserving the owner's provider restriction.
- Generation failure rules have regression tests beside the helper, run with bun run test.

- Report Razorpay checkout uses server-owned prices, ownership-checked purchases, and authenticated provider reads; client callbacks and webhook payloads never prove payment.
- Verified Razorpay topup rows grant the existing generation allowance once; do not separately increment credits during confirmation.
- Shared Razorpay server logic stays under functions/_shared; report and dashboard top-ups use the same verified checkout, while manual marketplace payments remain separate.
- Dashboard account data is one user-keyed query refreshed after checkout, on focus, and while payments are pending; show purchased, used, and remaining separately to avoid confusing allowance with balance.
