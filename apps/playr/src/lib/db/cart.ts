import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPlayrBrandId, ORG_ID } from './brand';
import { logEvent } from '@/lib/logger';
import {
  convertPatch,
  inventoryAvailable,
  reservePatch,
} from './inventory';

export type DbCartLineInput = {
  variantId: string;
  quantity: number;
  unitPrice: number;
};

export async function getOrCreateUserCart(userId: string) {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();

  const { data: existing } = await admin
    .from('carts')
    .select('*')
    .eq('brand_id', brandId)
    .eq('customer_id', userId)
    .eq('status', 'active')
    .maybeSingle();

  if (existing) return existing;

  const { data, error } = await admin
    .from('carts')
    .insert({
      organization_id: ORG_ID,
      brand_id: brandId,
      customer_id: userId,
      status: 'active',
      item_count: 0,
      subtotal: 0,
      currency: 'INR',
      metadata: {},
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function replaceCartItems(cartId: string, lines: DbCartLineInput[]) {
  const admin = createAdminClient();
  await admin.from('cart_items').delete().eq('cart_id', cartId);

  if (!lines.length) {
    await admin.from('carts').update({ item_count: 0, subtotal: 0 }).eq('id', cartId);
    return;
  }

  const rows = lines.map((l) => ({
    cart_id: cartId,
    variant_id: l.variantId,
    quantity: l.quantity,
    unit_price: l.unitPrice,
    currency: 'INR',
  }));

  const { error } = await admin.from('cart_items').insert(rows);
  if (error) throw error;

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  await admin
    .from('carts')
    .update({
      item_count: lines.reduce((s, l) => s + l.quantity, 0),
      subtotal,
      updated_at: new Date().toISOString(),
    })
    .eq('id', cartId);
}

export async function getCartWithPrices(userId: string) {
  const admin = createAdminClient();
  const cart = await getOrCreateUserCart(userId);
  const { data: items } = await admin
    .from('cart_items')
    .select('*, product_variants(id, sku, title, price, product_id, products(id, title, slug, featured_image_url, brand_id, status))')
    .eq('cart_id', cart.id);

  const brandId = await getPlayrBrandId();
  const safe = (items || []).filter((row: any) => {
    const product = row.product_variants?.products;
    return product && product.brand_id === brandId && product.status === 'active';
  });

  return { cart, items: safe };
}

export async function reserveLinesForCheckout(params: {
  userId: string;
  orderId: string;
  lines: Array<{ variantId: string; productId: string; quantity: number }>;
}) {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const reservationIds: string[] = [];

  for (const line of params.lines) {
    const { data: inv, error: invErr } = await admin
      .from('inventory')
      .select('*')
      .eq('variant_id', line.variantId)
      .maybeSingle();

    if (invErr) throw invErr;
    const available = inventoryAvailable(inv as Record<string, unknown> | null);
    if (available !== null && available < line.quantity) {
      logEvent('error', 'inventory.insufficient', {
        variantId: line.variantId,
        available,
        requested: line.quantity,
      });
      throw new Error('INSUFFICIENT_STOCK');
    }

    const { data: rpcId, error: rpcErr } = await admin.rpc('reserve_inventory', {
      p_variant_id: line.variantId,
      p_product_id: line.productId,
      p_quantity: line.quantity,
      p_owner: params.userId,
      p_expires_at: expiresAt,
      p_brand_id: brandId,
      p_order_id: params.orderId,
    });

    if (!rpcErr && rpcId) {
      reservationIds.push(String(rpcId));
      if (params.orderId) {
        await admin
          .from('inventory_reservations')
          .update({ order_id: params.orderId })
          .eq('id', rpcId);
      }
      continue;
    }

    // Fallback atomic-ish update
    if (!inv) {
      const { data: resRow, error: resErr } = await admin
        .from('inventory_reservations')
        .insert({
          brand_id: brandId,
          order_id: params.orderId,
          product_id: line.productId,
          variant_id: line.variantId,
          reserved_quantity: line.quantity,
          reservation_state: 'held',
          reservation_owner: params.userId,
          expires_at: expiresAt,
        })
        .select('id')
        .single();
      if (resErr) throw resErr;
      reservationIds.push(resRow.id);
      continue;
    }

    const patch = reservePatch(inv as Record<string, unknown>, line.quantity);
    let up = admin.from('inventory').update(patch).eq('variant_id', line.variantId);
    if ('reserved_quantity' in inv) {
      up = up.eq('reserved_quantity', inv.reserved_quantity ?? 0);
    } else if ('reserved' in inv) {
      up = up.eq('reserved', inv.reserved ?? 0);
    }
    const { error: upErr } = await up;
    if (upErr) throw new Error('INSUFFICIENT_STOCK');

    const { data: resRow, error: resErr } = await admin
      .from('inventory_reservations')
      .insert({
        brand_id: brandId,
        order_id: params.orderId,
        product_id: line.productId,
        variant_id: line.variantId,
        reserved_quantity: line.quantity,
        reservation_state: 'held',
        reservation_owner: params.userId,
        expires_at: expiresAt,
      })
      .select('id')
      .single();

    if (resErr) throw resErr;
    reservationIds.push(resRow.id);
  }

  return reservationIds;
}

export async function convertReservationsForOrder(orderId: string) {
  const admin = createAdminClient();
  const { data: rows } = await admin
    .from('inventory_reservations')
    .select('*')
    .eq('order_id', orderId)
    .in('reservation_state', ['pending', 'held']);

  for (const r of rows || []) {
    const { error: rpcErr } = await admin.rpc('convert_reservation', {
      p_reservation_id: r.id,
    });
    if (rpcErr) {
      const { error: aliasErr } = await admin.rpc('convert_inventory_reservation', {
        p_reservation_id: r.id,
      });
      if (!aliasErr) continue;
      const { data: inv } = await admin
        .from('inventory')
        .select('*')
        .eq('variant_id', r.variant_id)
        .maybeSingle();
      if (inv) {
        const patch = convertPatch(inv as Record<string, unknown>, r.reserved_quantity);
        const q = admin.from('inventory').update(patch).eq('variant_id', r.variant_id);
        if (inv.id) await q.eq('id', inv.id);
        else await q;
      }
      await admin
        .from('inventory_reservations')
        .update({
          reservation_state: 'converted',
          converted_at: new Date().toISOString(),
        })
        .eq('id', r.id);
    }
  }
}
