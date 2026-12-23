import { NextResponse } from 'next/server';

/**
 * Legacy Razorpay webhook — permanently retired.
 * PlayR production payments use Easebuzz only: POST /api/webhooks/easebuzz
 */
export async function POST() {
  return NextResponse.json(
    {
      error: 'Gone',
      message: 'Razorpay webhooks are disabled. Use /api/webhooks/easebuzz',
      paymentGateway: 'easebuzz',
    },
    { status: 410 }
  );
}

export async function GET() {
  return POST();
}
