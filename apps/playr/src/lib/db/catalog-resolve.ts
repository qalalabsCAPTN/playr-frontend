import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPlayrBrandId } from './brand';
import { inventoryAvailable } from './inventory';

export type ClientCartLine = {
  productId?: string;
  variantId?: string;
  sku?: string;
  slug?: string;
  title?: string;
  quantity?: number;
  price?: number;
  gstPercent?: number;
  size?: string;
};

export type ResolvedLine = {
  productId: string;
  variantId: string;
  sku: string;
  title: string;
  quantity: number;
  /** Server price (MRP) — never trust client */
  price: number;
  gstPercent: number;
  available: number;
};

type VariantRow = {
  id: string;
  sku: string;
  title: string;
  price: number;
  product_id: string;
  products?: {
    id: string;
    title: string;
    brand_id: string;
    status: string;
    slug?: string;
  } | null;
};

/**
 * Resolve cart lines against PlayR brand catalog. Client prices ignored.
 */
export async function resolvePlayrCartLines(lines: ClientCartLine[]): Promise<ResolvedLine[]> {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const resolved: ResolvedLine[] = [];

  for (const line of lines) {
    const qty = Math.max(1, Math.floor(Number(line.quantity) || 1));
    let variant: VariantRow | null = null;

    if (line.variantId && /^[0-9a-f-]{36}$/i.test(line.variantId)) {
      const { data } = await admin
        .from('product_variants')
        .select('id, sku, title, price, product_id, products(id, title, brand_id, status, slug)')
        .eq('id', line.variantId)
        .maybeSingle();
      variant = (data as unknown as VariantRow) || null;
    }

    if (!variant && line.sku) {
      const { data } = await admin
        .from('product_variants')
        .select('id, sku, title, price, product_id, products(id, title, brand_id, status, slug)')
        .eq('sku', line.sku)
        .maybeSingle();
      variant = (data as unknown as VariantRow) || null;
    }

    if (!variant && (line.slug || line.productId)) {
      let productId = line.productId;
      if (!productId || !/^[0-9a-f-]{36}$/i.test(productId)) {
        const slug = line.slug || String(line.productId || '');
        const { data: product } = await admin
          .from('products')
          .select('id')
          .eq('brand_id', brandId)
          .eq('slug', slug)
          .eq('status', 'active')
          .maybeSingle();
        productId = product?.id;
      }
      if (productId) {
        let q = admin
          .from('product_variants')
          .select('id, sku, title, price, product_id, products(id, title, brand_id, status, slug)')
          .eq('product_id', productId)
          .eq('is_active', true);
        if (line.size) {
          q = q.ilike('title', `%${line.size}%`);
        }
        const { data: variants } = await q.limit(5);
        variant = variants?.[0] ? (variants[0] as unknown as VariantRow) : null;
      }
    }

    if (
      !variant?.products ||
      variant.products.brand_id !== brandId ||
      variant.products.status !== 'active'
    ) {
      throw new Error(`INVALID_LINE:${line.sku || line.variantId || line.productId || line.title}`);
    }

    const { data: inv } = await admin
      .from('inventory')
      .select('*')
      .eq('variant_id', variant.id)
      .maybeSingle();

    const availableCount = inventoryAvailable(inv as Record<string, unknown> | null);
    const available = availableCount === null ? qty : availableCount;
    if (available < qty) {
      throw new Error(`INSUFFICIENT_STOCK:${variant.sku}`);
    }

    const serverPrice = Number(
      (variant as VariantRow & { price_inr?: number }).price ??
        (variant as VariantRow & { price_inr?: number }).price_inr ??
        0
    );
    const variantGst = Number((variant as VariantRow & { gst_percent?: number }).gst_percent);
    const gstPercent = variantGst === 18 ? 18 : variantGst === 5 ? 5 : 5;

    resolved.push({
      productId: variant.product_id,
      variantId: variant.id,
      sku: variant.sku,
      title: `${variant.products.title}${variant.title ? ` / ${variant.title}` : ''}`,
      quantity: qty,
      price: serverPrice,
      gstPercent,
      available,
    });
  }

  return resolved;
}
