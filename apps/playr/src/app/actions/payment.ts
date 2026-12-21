"use server"

/**
 * Legacy Razorpay server actions — permanently disabled.
 * Checkout uses Easebuzz via POST /api/checkout/create.
 */

export async function createRazorpayOrderAction(_amount: number) {
  void _amount;
  throw new Error(
    'Razorpay is disabled for PlayR. Use Easebuzz checkout (/api/checkout/create).'
  );
}

export async function verifyPaymentSignatureAction(
  _razorpayOrderId: string,
  _razorpayPaymentId: string,
  _razorpaySignature: string
) {
  void _razorpayOrderId;
  void _razorpayPaymentId;
  void _razorpaySignature;
  throw new Error(
    'Razorpay signature verification is disabled. Payments are confirmed via Easebuzz webhooks.'
  );
}
