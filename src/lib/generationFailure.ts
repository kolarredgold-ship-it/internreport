export const GENERATION_UNAVAILABLE = 'Report generation is temporarily unavailable. Please try again later. No generation credit was used.';

export async function getGenerationFailure(error: unknown): Promise<string | null> {
  const context = (error as { context?: Response })?.context;
  if (!context || typeof context.clone !== 'function') return null;
  try {
    const body = await context.clone().json();
    return body.code === 'DEEPSEEK_UNAVAILABLE' ? GENERATION_UNAVAILABLE : null;
  } catch { return null; }
}

export function shouldConsumeGenerationCredit(completed: number, expected: number, failed: number, stopped: boolean, unavailable: boolean) {
  return expected > 0 && completed === expected && failed === 0 && !stopped && !unavailable;
}

export const GENERATION_LIMIT_MESSAGE = 'Generation limit reached. Please top up.';

// The server refuses generation once the free allowance is used; the browser must stop the run
// instead of retrying, and show the top-up dialog.
export async function getGenerationLimitFailure(error: unknown): Promise<string | null> {
  const context = (error as { context?: Response })?.context;
  if (!context || typeof context.clone !== 'function' || context.status !== 403) return null;
  try {
    const body = await context.clone().json();
    const message = typeof body?.error === 'string' ? body.error : '';
    return message.includes('Generation limit reached') ? message : null;
  } catch { return null; }
}
