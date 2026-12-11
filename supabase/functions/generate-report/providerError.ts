export class ProviderUnavailableError extends Error {
  constructor() {
    super('Report generation is temporarily unavailable. Please try again later. No generation credit was used.');
    this.name = 'ProviderUnavailableError';
  }
}
export function checkProviderStatus(status: number) {
  if (status === 402) throw new ProviderUnavailableError();
}
