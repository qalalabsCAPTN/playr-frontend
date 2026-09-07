import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPlayrBrandId } from './brand';

export async function listWishlist(userId: string) {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const { data, error } = await admin
    .from('wishlists')
    .select('product_id, created_at, products(id, title, slug, featured_image_url, brand_id, status, product_variants(price, sku))')
    .eq('user_id', userId);
  if (error) throw error;

  return (data || []).filter((row: any) => {
    const p = row.products;
    return p && p.brand_id === brandId && p.status === 'active';
  });
}

export async function addWishlistItem(userId: string, productId: string) {
  const admin = createAdminClient();
  const brandId = await getPlayrBrandId();
  const { data: product } = await admin
    .from('products')
    .select('id, brand_id, status')
    .eq('id', productId)
    .maybeSingle();
  if (!product || product.brand_id !== brandId || product.status !== 'active') {
    throw new Error('PRODUCT_NOT_FOUND');
  }
  const { error } = await admin.from('wishlists').upsert(
    { user_id: userId, product_id: productId },
    { onConflict: 'user_id,product_id' }
  );
  if (error) throw error;
}

export async function removeWishlistItem(userId: string, productId: string) {
  const admin = createAdminClient();
  const { error } = await admin
    .from('wishlists')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);
  if (error) throw error;
}
