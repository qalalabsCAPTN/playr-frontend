import 'server-only';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { resolveAdminActor } from '@/lib/auth/admin';

export async function getSessionIdentity(): Promise<{ id: string | null; email: string | null }> {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id || null;
  const email = session?.user?.email?.trim().toLowerCase() || null;
  return { id, email };
}

/** null means the caller may act as this user. */
export async function denyUnlessSelfOrAdmin(userId: string): Promise<NextResponse | null> {
  const { id } = await getSessionIdentity();
  if (id && id === userId) return null;
  const admin = await resolveAdminActor();
  if (admin) return null;
  if (!id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

export async function denyUnlessOrderAccess(order: {
  userId?: string | null;
  email?: string | null;
  shippingAddress?: { email?: string | null } | null;
}): Promise<NextResponse | null> {
  const admin = await resolveAdminActor();
  if (admin) return null;
  const { id, email } = await getSessionIdentity();
  if (!id && !email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const orderEmail = String(order.email || order.shippingAddress?.email || '').trim().toLowerCase();
  if ((id && order.userId && id === order.userId) || (email && orderEmail && email === orderEmail)) {
    return null;
  }
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}
