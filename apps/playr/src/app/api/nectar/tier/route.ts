/**
 * BFF: GET /api/nectar/tier
 * Session-scoped tier derived from Core XP. Platform token stays server-side.
 */
import { NextResponse } from 'next/server';
import { getSessionIdentity } from '@/lib/auth/session-user';
import { nextTierPoints, readNectarLoyaltyForPlayrUser } from '@/lib/nectar/loyalty-read';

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
    tier: loyalty.tier,
    xp: loyalty.xp,
    loyaltyCoins: loyalty.loyaltyCoins,
    nextTierPoints: nextTierPoints(loyalty.tier),
    nectarUserId: loyalty.nectarUserId,
    source: loyalty.source,
  });
}
