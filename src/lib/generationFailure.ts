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
