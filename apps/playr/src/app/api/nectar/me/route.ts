/**
 * BFF: GET /api/nectar/me — session → NECTAR loyalty snapshot.
 */
import { NextResponse } from 'next/server';
import { getSessionIdentity } from '@/lib/auth/session-user';
import { readNectarLoyaltyForPlayrUser, nextTierPoints } from '@/lib/nectar/loyalty-read';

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
    playrUserId: id,
    nectarUserId: loyalty.nectarUserId,
    balance: loyalty.loyaltyCoins,
    xp: loyalty.xp,
    tier: loyalty.tier,
    nextTierAt: nextTierPoints(loyalty.tier),
    wallets: loyalty.wallets,
    source: loyalty.source,
  });
}
