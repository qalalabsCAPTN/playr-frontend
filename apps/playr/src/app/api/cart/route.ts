import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isGcrDatabaseConfigured } from '@/lib/db/brand';
import { ensurePlayrCustomer } from '@/lib/db/users';
import {
  getOrCreateUserCart,
  getCartWithPrices,
  replaceCartItems,
} from '@/lib/db/cart';
import { resolvePlayrCartLines } from '@/lib/db/catalog-resolve';
import { logEvent } from '@/lib/logger';

export const runtime = 'nodejs';

async function requireCustomer() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  const sessionUserId = (session.user as { id?: string }).id;
  return ensurePlayrCustomer({
    email: session.user.email,
    name: session.user.name,
    sessionUserId,
  });
}

/** GET /api/cart — server cart with brand-scoped prices */
export async function GET() {
  if (!isGcrDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }
  const customer = await requireCustomer();
  if (!customer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { cart, items } = await getCartWithPrices(customer.id);
  return NextResponse.json({
    cartId: cart.id,
    items: items.map((row: any) => ({
      id: row.id,
      variantId: row.variant_id,
      quantity: row.quantity,
      unitPrice: row.product_variants?.price ?? row.unit_price,
      sku: row.product_variants?.sku,
      title: row.product_variants?.products?.title,
      slug: row.product_variants?.products?.slug,
      image: row.product_variants?.products?.featured_image_url,
      productId: row.product_variants?.product_id,
    })),
  });
}

/** PUT /api/cart — replace cart from client lines (prices re-resolved server-side) */
export async function PUT(req: Request) {
  if (!isGcrDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }
  const customer = await requireCustomer();
  if (!customer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const lines = Array.isArray(body?.items) ? body.items : [];
    const resolved = lines.length ? await resolvePlayrCartLines(lines) : [];
    const cart = await getOrCreateUserCart(customer.id);
    await replaceCartItems(
      cart.id,
      resolved.map((l) => ({
        variantId: l.variantId,
        quantity: l.quantity,
        unitPrice: l.price,
      }))
    );
    return NextResponse.json({ ok: true, itemCount: resolved.length });
  } catch (err) {
    logEvent('error', 'cart.put_failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'cart_failed' },
      { status: 400 }
    );
  }
}
