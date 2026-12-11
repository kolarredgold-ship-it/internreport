export function generationAllowance(verifiedTopups: number, generationsUsed: number) {
  const purchased = verifiedTopups * 3;
  const total = 1 + purchased;
  return { purchased, total, used: generationsUsed, remaining: Math.max(0, total - generationsUsed) };
}