import { test, expect } from 'vitest';
import { getGenerationFailure, getGenerationLimitFailure, GENERATION_UNAVAILABLE, GENERATION_LIMIT_MESSAGE, shouldConsumeGenerationCredit } from './generationFailure';
import { checkProviderStatus, ProviderUnavailableError } from '../../supabase/functions/generate-report/providerError.ts';

test('DeepSeek insufficient balance becomes a recoverable unavailable error', () => {
  expect(() => checkProviderStatus(402)).toThrow(ProviderUnavailableError);
  expect(() => checkProviderStatus(200)).not.toThrow();
});
test('browser reads provider unavailable response instead of generic function error', async () => {
  expect(await getGenerationFailure({ context: new Response(JSON.stringify({code:'DEEPSEEK_UNAVAILABLE'}), {status:503}) })).toBe(GENERATION_UNAVAILABLE);
});
test('server limit refusal stops the run and shows the top-up dialog', async () => {
  const error = { context: new Response(JSON.stringify({ error: GENERATION_LIMIT_MESSAGE }), { status: 403 }) };
  expect(await getGenerationLimitFailure(error)).toBe(GENERATION_LIMIT_MESSAGE);
});
test('a locked chapter refusal is not the generation limit', async () => {
  const error = { context: new Response(JSON.stringify({ error: 'Chapter IV and Bibliography require a verified ₹499 top-up.' }), { status: 403 }) };
  expect(await getGenerationLimitFailure(error)).toBeNull();
});
test('provider outage is not reported as a generation limit', async () => {
  const error = { context: new Response(JSON.stringify({ code: 'DEEPSEEK_UNAVAILABLE' }), { status: 503 }) };
  expect(await getGenerationLimitFailure(error)).toBeNull();
});
test('failed generation consumes no credit', () => {
  expect(shouldConsumeGenerationCredit(0, 5, 5, false, true)).toBe(false);
});
test('partially generated report consumes no credit', () => {
  expect(shouldConsumeGenerationCredit(2, 5, 3, false, false)).toBe(false);
});
test('completed report consumes a credit', () => {
  expect(shouldConsumeGenerationCredit(5, 5, 0, false, false)).toBe(true);
});
test('stopped report consumes no credit', () => {
  expect(shouldConsumeGenerationCredit(5, 5, 0, true, false)).toBe(false);
});
