/**
 * BFF: GET /api/nectar/xp
 * Session-scoped Core XP + tier. Platform token stays server-side.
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

  const xp = loyalty.xp;
  let currentTier: { id: string; name: string } = { id: loyalty.tier, name: loyalty.tier };
  let nextTier: { id: string; name: string } | null = null;
  let xpToNextTier: number | null = null;
  let progressPercent = 0;

  if (xp >= 5000) {
    currentTier = { id: 'elite', name: 'Elite' };
    progressPercent = 100;
  } else if (xp >= 2000) {
    currentTier = { id: 'gold', name: 'Gold' };
    nextTier = { id: 'elite', name: 'Elite' };
    xpToNextTier = 5000 - xp;
    progressPercent = Math.min(100, Math.max(0, ((xp - 2000) / 3000) * 100));
  } else if (xp >= 500) {
    currentTier = { id: 'silver', name: 'Silver' };
    nextTier = { id: 'gold', name: 'Gold' };
    xpToNextTier = 2000 - xp;
    progressPercent = Math.min(100, Math.max(0, ((xp - 500) / 1500) * 100));
  } else {
    currentTier = { id: 'bronze', name: 'Bronze' };
    nextTier = { id: 'silver', name: 'Silver' };
    xpToNextTier = 500 - xp;
    progressPercent = Math.min(100, Math.max(0, (xp / 500) * 100));
  }

  return NextResponse.json({
    userId: id,
    totalXP: xp,
    currentTier,
    nextTier,
    xpToNextTier,
    progressPercent,
    nectarUserId: loyalty.nectarUserId,
    source: loyalty.source,
  });
}
