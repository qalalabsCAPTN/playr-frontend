/**
 * BFF: GET /api/nectar/wallet
 * Session-scoped Core wallet read. Platform token stays server-side.
 */
import { NextResponse } from 'next/server';
import { getSessionIdentity } from '@/lib/auth/session-user';
import { readNectarLoyaltyForPlayrUser } from '@/lib/nectar/loyalty-read';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { id, email } = await getSessionIdentity();
  if (!id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const loyalty = await readNectarLoyaltyForPlayrUser({
    playrUserId: id,
    email,
  });

  return NextResponse.json({
    balance: loyalty.loyaltyCoins,
    currency: 'INR',
    wallets: loyalty.wallets,
    nectarUserId: loyalty.nectarUserId,
    source: loyalty.source,
  });
}
