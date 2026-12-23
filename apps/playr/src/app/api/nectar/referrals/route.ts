/**
 * BFF: GET /api/nectar/referrals — session-scoped referral code + stats.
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

  const loyalty = await readNectarLoyaltyForPlayrUser({ playrUserId: id, email });

  let code = id.slice(0, 8).toUpperCase();
  try {
    const { getDbUserById } = await import('@playr/nectar-core');
    const user = (await getDbUserById(id)) as Record<string, unknown> | null;
    if (user && typeof user.referralCode === 'string' && user.referralCode) {
      code = user.referralCode;
    }
  } catch {
    /* keep derived code */
  }

  return NextResponse.json({
    code,
    shareUrl: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/?ref=${encodeURIComponent(code)}`,
    stats: {
      total: 0,
      converted: 0,
      pending: 0,
      earnedPoints: 0,
    },
    nectarUserId: loyalty.nectarUserId,
    source: loyalty.source,
  });
}
