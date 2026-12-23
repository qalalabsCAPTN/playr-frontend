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
  if (handle === 'lsg') return 'lucknow-super-giants'
  if (handle === 'srh') return 'sunrisers-hyderabad'
  return handle
}

export async function getStorefrontCollection(handle: string): Promise<BluorngProduct[]> {
  const exactFallback = getCollectionProducts(handle, false)
  const fallback = exactFallback.length > 0 ? exactFallback : getCollectionProducts(handle, true)
  try {
    let live = await NectarCommerce.getCollection(shopifyCollectionSlug(handle))
    let mapped = (live.products || []).map(nectarToBluorng)
    if (mapped.length === 0 && handle !== 'all-products' && handle !== 'all') {
      live = await NectarCommerce.getCollection('all')
      mapped = (live.products || []).map(nectarToBluorng)
    }
    if (mapped.length === 0) return fallback

    if (handle === 'all-products' || handle === 'all') {
      return mergeCatalog(mapped, fallback)
    }

    if (handle === 'new-in') {
      return mergeCatalog(mapped.slice(0, 24), fallback).slice(0, 16)
    }

    const merged = mergeCatalog(mapped, exactFallback)
    const exactHandles = new Set(exactFallback.map((product) => product.handle))
    const needle = handle.toLowerCase().replace(/-/g, ' ')
    const aliasMap: Record<string, string[]> = {
      csk: ['csk', 'chennai super kings'],
      lsg: ['lsg', 'lucknow super giants'],
      srh: ['srh', 'sunrisers hyderabad'],
      'up-yoddhas': ['up yoddhas', 'yoddha'],
      'seattle-orcas': ['seattle orcas', 'orcas'],
      pickleball: ['pickleball', 'paddle'],
      topwear: ['topwear', 'top wear', 't-shirt', 'tee', 'polo', 'jersey', 'shirt', 'hoodie', 'jacket', 'sweatshirt'],
      bottomwear: ['bottomwear', 'bottom wear', 'track pant', 'trackpant', 'jogger', 'shorts', 'short', 'trouser', 'pant', 'legging'],
      'top-wear': ['topwear', 'top wear', 't-shirt', 'tee', 'polo', 'jersey', 'shirt', 'hoodie', 'jacket'],
      'bottom-wear': ['bottomwear', 'bottom wear', 'track pant', 'trackpant', 'jogger', 'shorts', 'short', 'trouser', 'pant'],
      polos: ['polo', 'travel polo', 'polo tshirt'],
      polo: ['polo', 'travel polo', 'polo tshirt'],
      't-shirt': ['t-shirt', 'tshirt', 'tee', 'oversize tee'],
      tees: ['t-shirt', 'tshirt', 'tee', 'oversize tee'],
      jersey: ['jersey'],
      jerseys: ['jersey'],
      equipments: ['bat', 'ball', 'kitbag', 'gloves', 'guard', 'cushion', 'mat', 'pickleball', 'paddle'],
      equipment: ['bat', 'ball', 'kitbag', 'gloves', 'guard', 'cushion', 'mat', 'pickleball', 'paddle'],
      swimming: ['goggles', 'swim'],
      men: ['men', 'mens', 'jersey', 'polo', 't-shirt', 'track pant', 'shorts'],
      women: ['women', 'womens', 'legging', 'top', 'tee', 'shorts', 'swim'],
    }
    const needles = aliasMap[handle] || [needle]
    const filtered = merged.filter((product) => {
      if (exactHandles.has(product.handle)) return true
      const haystack = `${product.type} ${product.title} ${product.collections.join(' ')}`.toLowerCase()
      return needles.some((n) => haystack.includes(n))
    })
    if (filtered.length > 0) return filtered
    if (aliasMap[handle] || exactFallback.length > 0) return exactFallback
    return fallback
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
