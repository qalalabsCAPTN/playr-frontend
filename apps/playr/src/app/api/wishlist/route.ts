import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isGcrDatabaseConfigured } from '@/lib/db/brand';
import { ensurePlayrCustomer } from '@/lib/db/users';
import { addWishlistItem, listWishlist, removeWishlistItem } from '@/lib/db/wishlist';

export const runtime = 'nodejs';

async function requireCustomer() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  return ensurePlayrCustomer({
    email: session.user.email,
    name: session.user.name,
    sessionUserId: (session.user as { id?: string }).id,
  });
}

export async function GET() {
  if (!isGcrDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }
  const customer = await requireCustomer();
  if (!customer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rows = await listWishlist(customer.id);
  return NextResponse.json({
    items: rows.map((row: any) => ({
      productId: row.product_id,
      title: row.products?.title,
      slug: row.products?.slug,
      imageSrc: row.products?.featured_image_url,
      price: row.products?.product_variants?.[0]?.price ?? 0,
    })),
  });
}

export async function POST(req: Request) {
  if (!isGcrDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }
  const customer = await requireCustomer();
  if (!customer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const productId = String(body?.productId || '');
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 });
  await addWishlistItem(customer.id, productId);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  if (!isGcrDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }
  const customer = await requireCustomer();
  if (!customer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const productId =
    String(body?.productId || '') || new URL(req.url).searchParams.get('productId') || '';
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 });
  await removeWishlistItem(customer.id, productId);
  return NextResponse.json({ ok: true });
}
