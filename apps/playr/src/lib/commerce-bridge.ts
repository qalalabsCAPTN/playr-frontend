import type { CartItem, WishlistItem } from '@playr/nectar-core'
import { getProduct, type BluorngProduct } from '@/lib/bluorng-data'

export const LEGACY_CART_KEY = 'playr_cart_items'
export const CANONICAL_CART_KEY = 'playr_cart'
export const CANONICAL_WISHLIST_KEY = 'playr_wishlist'

export function cartLineId(productId: string, size: string): string {
  return `${productId}|${size}`
}

export function bluorngToCartItem(
  product: BluorngProduct,
  size: string = 'M',
  quantity: number = 1
): CartItem {
  return {
    id: cartLineId(product.handle, size),
    productId: product.handle,
    variantId: size,
    title: product.title,
    price: product.price,
    imageSrc: product.images[0] || '',
    colorName: inferColorName(product.title),
    size,
    quantity,
  }
}

export function bluorngToWishlistItem(product: BluorngProduct): WishlistItem {
  return {
    productId: product.handle,
    title: product.title,
    price: product.price,
    imageSrc: product.images[0] || '',
    category: product.type || '',
  }
}

export function cartItemToLine(item: CartItem): {
  key: string
  product: BluorngProduct
  size: string
  qty: number
} {
  const catalog = getProduct(item.productId)
  const images = item.imageSrc
    ? [item.imageSrc, ...(catalog?.images || []).filter((src) => src !== item.imageSrc)]
    : catalog?.images || []

  const product: BluorngProduct = catalog
    ? {
        ...catalog,
        title: item.title || catalog.title,
        price: item.price ?? catalog.price,
        images: images.length > 0 ? images : catalog.images,
      }
    : {
        handle: item.productId,
        title: item.title,
        price: item.price,
        compareAt: null,
        type: '',
        collections: [],
        images,
        description: '',
        details: [],
      }

  return {
    key: item.id,
    product,
    size: item.size,
    qty: item.quantity,
  }
}

export function wishlistItemToBluorng(item: WishlistItem): BluorngProduct {
  const catalog = getProduct(item.productId)
  if (catalog) {
    return {
      ...catalog,
      title: item.title || catalog.title,
      price: item.price ?? catalog.price,
      images: item.imageSrc
        ? [item.imageSrc, ...catalog.images.filter((src) => src !== item.imageSrc)]
        : catalog.images,
    }
  }

  return {
    handle: item.productId,
    title: item.title,
    price: item.price,
    compareAt: null,
    type: item.category || '',
    collections: [],
    images: item.imageSrc ? [item.imageSrc] : [],
    description: '',
    details: [],
  }
}

export function isNectarWishlistItem(value: unknown): value is WishlistItem {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.productId === 'string' && typeof item.title === 'string' && !Array.isArray(item.images)
}

export function isBluorngProductShape(value: unknown): value is BluorngProduct {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.handle === 'string' && Array.isArray(item.images)
}

export function isLegacyCartLine(value: unknown): value is {
  key?: string
  product: BluorngProduct
  size: string
  qty: number
} {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return isBluorngProductShape(item.product) && typeof item.size === 'string' && typeof item.qty === 'number'
}

export function isNectarCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && typeof item.productId === 'string' && typeof item.quantity === 'number'
}

export function parseStoredCart(rawCanonical: string | null, rawLegacy: string | null): CartItem[] {
  const nectarItems = parseJsonArray(rawCanonical).filter(isNectarCartItem)
  const legacyItems = parseJsonArray(rawLegacy)
    .filter(isLegacyCartLine)
    .map((line) => bluorngToCartItem(line.product, line.size, line.qty))

  return mergeCartItems(nectarItems, legacyItems)
}

export function parseStoredWishlist(raw: string | null): WishlistItem[] {
  const parsed = parseJsonArray(raw)
  const migrated: WishlistItem[] = []
  const seen = new Set<string>()

  for (const entry of parsed) {
    let item: WishlistItem | null = null
    if (isNectarWishlistItem(entry)) {
      item = {
        productId: entry.productId,
        title: entry.title,
        price: typeof entry.price === 'number' ? entry.price : 0,
        imageSrc: entry.imageSrc || '',
        category: entry.category || '',
      }
    } else if (isBluorngProductShape(entry)) {
      item = bluorngToWishlistItem(entry)
    }

    if (!item || seen.has(item.productId)) continue
    seen.add(item.productId)
    migrated.push(item)
  }

  return migrated
}

function mergeCartItems(primary: CartItem[], incoming: CartItem[]): CartItem[] {
  const merged = [...primary]
  for (const item of incoming) {
    const existing = merged.find((row) => row.id === item.id)
    if (existing) {
      existing.quantity += item.quantity
    } else {
      merged.push({ ...item })
    }
  }
  return merged
}

function parseJsonArray(raw: string | null): unknown[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function inferColorName(title: string): string {
  const parts = title.split('—')
  if (parts.length > 1) {
    return parts[parts.length - 1].trim() || 'Default'
  }
  return 'Default'
}
