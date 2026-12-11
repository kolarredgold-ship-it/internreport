import { test, expect } from 'vitest';
import { getGenerationFailure, GENERATION_UNAVAILABLE, shouldConsumeGenerationCredit } from './generationFailure';
import { checkProviderStatus, ProviderUnavailableError } from '../../supabase/functions/generate-report/providerError.ts';

test('DeepSeek insufficient balance becomes a recoverable unavailable error', () => {
  expect(() => checkProviderStatus(402)).toThrow(ProviderUnavailableError);
  expect(() => checkProviderStatus(200)).not.toThrow();
});
test('browser reads provider unavailable response instead of generic function error', async () => {
  expect(await getGenerationFailure({ context: new Response(JSON.stringify({code:'DEEPSEEK_UNAVAILABLE'}), {status:503}) })).toBe(GENERATION_UNAVAILABLE);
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
