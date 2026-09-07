/**
 * PlayR payment mode — Easebuzz only (no Stripe, no live Razorpay).
 *
 * NEXT_PUBLIC_PAYMENT_MODE = mock | test | production
 * - mock: local simulation only (NODE_ENV !== production)
 * - test: Easebuzz EASEBUZZ_ENV=test
 * - production: Easebuzz EASEBUZZ_ENV=prod on Vercel production
 */

export type PaymentMode = 'mock' | 'test' | 'production';

export function getPaymentMode(): PaymentMode {
  const explicit = (process.env.NEXT_PUBLIC_PAYMENT_MODE || '').toLowerCase().trim();
  const isProdRuntime = process.env.NODE_ENV === 'production';

  if (!isProdRuntime) {
    if (explicit === 'test') return 'test';
    return 'mock';
  }

  if (explicit === 'production') return 'production';
  if (explicit === 'test') return 'test';
  // Production runtime without explicit mode refuses mock checkout at the API layer.
  return 'production';
}

export function isEasebuzzConfigured(): boolean {
  return Boolean(
    process.env.EASEBUZZ_MERCHANT_KEY?.trim() &&
      process.env.EASEBUZZ_SALT?.trim() &&
      (process.env.EASEBUZZ_ENV === 'test' || process.env.EASEBUZZ_ENV === 'prod')
  );
}

/** @deprecated Razorpay is not the PlayR production gateway. */
export function shouldLoadRazorpaySdk(): boolean {
  return false;
}

export function isLiveRazorpayEnabled(): boolean {
  return false;
}
