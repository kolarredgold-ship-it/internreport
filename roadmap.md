# Current tasks

- [x] Verify reported App.menuRef and NotFound.createRoot diagnostics: neither reference exists; code checks pass.
- [x] Handle DeepSeek insufficient balance gracefully, stop retries, and preserve credits on failed/partial generation; regression tests pass and function deployed.
- [x] Restore public password recovery while keeping existing profiles; browser and authorization tests pass.
- [x] Restore saved practice questions through protected access; real student received 20 saved questions without paid AI calls.
- [x] Check current DeepSeek availability: deployed generation returned content successfully.
- [ ] Verify delivery and use of a real password reset email: waits on the account owner's inbox. Request and update flow tested with mocked email/session responses.
