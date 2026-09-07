import { NectarCommerce, type Product } from '@playr/nectar-core'
import {
  collections,
  getCollectionProducts,
  products as staticProducts,
  type BluorngProduct,
} from '@/lib/bluorng-data'

export function nectarToBluorng(product: Product): BluorngProduct {
  const gallery = product.gallery?.length
    ? product.gallery
    : [product.imageSrc, product.hoverImageSrc].filter((src): src is string => Boolean(src))

  const soldOut =
    Array.isArray(product.variants) &&
    product.variants.length > 0 &&
    product.variants.every((variant) => (variant.inventory ?? 0) <= 0)

  return {
    handle: product.slug,
    title: product.title,
    price: product.price,
    compareAt: product.compareAtPrice ?? null,
    type: product.category || '',
    collections: [product.category, product.slug].filter(Boolean),
    images: gallery,
    description: product.description || '',
    details: product.specifications || [],
    soldOut,
  }
}

export function mergeCatalog(live: BluorngProduct[], fallback: BluorngProduct[]): BluorngProduct[] {
  const map = new Map<string, BluorngProduct>()
  for (const product of fallback) map.set(product.handle, product)
  for (const product of live) {
    const existing = map.get(product.handle)
    if (!existing) {
      map.set(product.handle, product)
      continue
    }
    map.set(product.handle, {
      ...existing,
      ...product,
      images: product.images.length > 0 ? product.images : existing.images,
      details: product.details.length > 0 ? product.details : existing.details,
      description: product.description || existing.description,
      collections: Array.from(new Set([...existing.collections, ...product.collections])),
    })
  }
  return Array.from(map.values())
}

function shopifyCollectionSlug(handle: string): string {
  if (handle === 'all-products' || handle === 'new-in' || handle === 'collection') return 'all'
  return handle
}

export async function getStorefrontCollection(handle: string): Promise<BluorngProduct[]> {
  const fallback = getCollectionProducts(handle)
  try {
    const live = await NectarCommerce.getCollection(shopifyCollectionSlug(handle))
    const mapped = (live.products || []).map(nectarToBluorng)
    if (mapped.length === 0) return fallback

    if (handle === 'all-products' || handle === 'all') {
      return mergeCatalog(mapped, fallback)
    }

    if (handle === 'new-in') {
      return mergeCatalog(mapped.slice(0, 24), fallback).slice(0, 16)
    }

    const merged = mergeCatalog(mapped, fallback)
    const fallbackHandles = new Set(fallback.map((product) => product.handle))
    const needle = handle.toLowerCase().replace(/-/g, ' ')
    const filtered = merged.filter((product) => {
      if (fallbackHandles.has(product.handle)) return true
      const haystack = `${product.type} ${product.title} ${product.collections.join(' ')}`.toLowerCase()
      return haystack.includes(needle)
    })
    return filtered.length > 0 ? filtered : fallback
  } catch {
    return fallback
  }
}

export async function getStorefrontProduct(handle: string): Promise<BluorngProduct | null> {
  const staticMatch = staticProducts.find((product) => product.handle === handle)
  try {
    const live = await NectarCommerce.getProduct(handle)
    if (!live) return staticMatch || null
    const mapped = nectarToBluorng(live)
    return staticMatch ? mergeCatalog([mapped], [staticMatch])[0] : mapped
  } catch {
    return staticMatch || null
  }
}

export async function getStorefrontCatalog(): Promise<BluorngProduct[]> {
  return getStorefrontCollection('all-products')
}

export function listCollections() {
  return Object.entries(collections)
}
