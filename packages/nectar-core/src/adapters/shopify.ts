import { Product, ProductVariant } from "../commerce/index"

/**
 * Native Cloud SQL catalog adapter (legacy filename kept for import paths).
 * Runtime source: Ecosystem Admin public catalog API backed by Cloud SQL `playr` DB.
 * No Shopify / playr.in products.json calls.
 */

function catalogBase(): string {
  const fromEnv =
    process.env.PLAYR_NATIVE_CATALOG_URL ||
    process.env.NEXT_PUBLIC_PLAYR_NATIVE_CATALOG_URL ||
    ""
  if (fromEnv) return fromEnv.replace(/\/$/, "")
  return "https://ecosystem-admin-ryxz4ibsba-el.a.run.app/api/public/playr-catalog"
}

function mapColorToHex(colorName: string): string {
  if (!colorName) return "#1a1a1a"
  const c = colorName.toLowerCase()
  if (c.includes("black")) return "#1a1a1a"
  if (c.includes("white")) return "#ffffff"
  if (c.includes("grey") || c.includes("gray")) return "#808080"
  if (c.includes("red")) return "#d32f2f"
  if (c.includes("blue")) return "#1976d2"
  if (c.includes("teal")) return "#009688"
  if (c.includes("yellow")) return "#fbc02d"
  if (c.includes("green")) return "#388e3c"
  if (c.includes("pink")) return "#c2185b"
  if (c.includes("/")) return "#4a4a4a"
  return "#1a1a1a"
}

function fixUrl(url: string | null | undefined): string {
  if (!url) return ""
  if (url.startsWith("//")) return `https:${url}`
  return url
}

function mapNativeProduct(data: any): Product {
  const variants: ProductVariant[] = (data.variants || []).map((v: any) => {
    const colorOptionIndex = (data.options || []).findIndex((o: any) => o.name.toLowerCase() === "color")
    const sizeOptionIndex = (data.options || []).findIndex((o: any) => o.name.toLowerCase() === "size")

    const colorName = colorOptionIndex !== -1 ? v[`option${colorOptionIndex + 1}`] : v.option1
    const sizeName = sizeOptionIndex !== -1 ? v[`option${sizeOptionIndex + 1}`] : v.option2

    const price =
      typeof v.price === "string" ? parseFloat(v.price) : typeof v.price === "number" ? v.price : 0
    const compareAtPrice = v.compare_at_price
      ? typeof v.compare_at_price === "string"
        ? parseFloat(v.compare_at_price)
        : v.compare_at_price
      : undefined

    return {
      id: v.id ? v.id.toString() : "unknown",
      name: v.title || data.title,
      sku: v.sku || `${data.handle}-${v.id}`,
      price,
      compareAtPrice,
      // Inventory authority is Unicommerce. Catalog never invents stock.
      inventory: v.available === false ? 0 : 1,
      color: colorName
        ? { name: colorName, hex: mapColorToHex(colorName), isWhite: colorName.toLowerCase().includes("white") }
        : undefined,
      size: sizeName || undefined,
    }
  })

  const colorsOption = (data.options || []).find((o: any) => o.name.toLowerCase() === "color")
  const colors = colorsOption
    ? colorsOption.values.map((name: string) => ({
        name,
        hex: mapColorToHex(name),
        isWhite: name.toLowerCase().includes("white"),
      }))
    : []

  const sizesOption = (data.options || []).find((o: any) => o.name.toLowerCase() === "size")
  const sizes = sizesOption ? sizesOption.values : []

  let rawPrice = data.price
  if (typeof rawPrice === "string") {
    rawPrice = parseFloat(rawPrice) * 100
  }

  let rawCompareAtPrice = data.compare_at_price || data.compare_at_price_max
  if (typeof rawCompareAtPrice === "string") {
    rawCompareAtPrice = parseFloat(rawCompareAtPrice) * 100
  }

  const price = rawPrice ? rawPrice / 100 : variants[0]?.price || 0
  const compareAtPrice = rawCompareAtPrice
    ? rawCompareAtPrice / 100
    : variants[0]?.compareAtPrice

  let badge = undefined
  if (compareAtPrice && compareAtPrice > price) {
    const discount = Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    badge = `${discount}% OFF`
  }

  let images: string[] = []
  if (Array.isArray(data.images)) {
    images = data.images.map((img: any) => (typeof img === "string" ? img : img.src || img))
  }

  const mainImage = data.featured_image
    ? typeof data.featured_image === "string"
      ? data.featured_image
      : data.featured_image.src || data.featured_image.url
    : images[0] || ""
  const hoverImage = images.length > 1 ? images[1] : undefined

  return {
    id: data.id ? data.id.toString() : "unknown",
    slug: data.handle,
    title: data.title,
    description: data.description || data.body_html || data.body || "",
    category: data.type || data.product_type || "Apparel",
    badge,
    price,
    compareAtPrice,
    imageSrc: fixUrl(mainImage),
    hoverImageSrc: hoverImage ? fixUrl(hoverImage) : undefined,
    gallery: images.map(fixUrl),
    variants,
    colors,
    sizes,
    specifications: data.tags || [],
    materialAndCare: {
      material: "Check product description for details.",
      care: "Machine wash cold. Check label for details.",
    },
    loyaltyPoints: 0,
  }
}

const FETCH_CONFIG = {
  next: { revalidate: 60 },
} as any

export async function fetchShopifyProduct(slug: string): Promise<Product | null> {
  try {
    const res = await fetch(`${catalogBase()}/products/${encodeURIComponent(slug)}`, FETCH_CONFIG)
    if (!res.ok) {
      if (res.status === 404) return null
      throw new Error(`Native catalog error: ${res.statusText}`)
    }
    const data = await res.json()
    return mapNativeProduct(data)
  } catch (error) {
    console.error("Failed to fetch native catalog product:", error)
    return null
  }
}

export async function fetchShopifyCollection(slug: string, limit: number = 250): Promise<Product[]> {
  try {
    const targetUrl =
      slug === "all" || slug === "new-arrivals" || !slug
        ? `${catalogBase()}/products?limit=${limit}`
        : `${catalogBase()}/collections/${encodeURIComponent(slug)}/products?limit=${limit}`

    const res = await fetch(targetUrl, FETCH_CONFIG)
    if (!res.ok) {
      if (res.status === 404 && slug !== "all") {
        return await fetchShopifyCollection("all", limit)
      }
      return []
    }
    const data = await res.json()
    if (!data.products || !Array.isArray(data.products)) return []
    return data.products.map((p: any) => mapNativeProduct(p))
  } catch (error) {
    console.error(`Failed to fetch native catalog collection [${slug}]:`, error)
    return []
  }
}

export async function searchShopifyProducts(query: string): Promise<Product[]> {
  try {
    const res = await fetch(
      `${catalogBase()}/search?q=${encodeURIComponent(query)}`,
      FETCH_CONFIG,
    )
    if (!res.ok) return []
    const data = await res.json()
    const products = data?.resources?.results?.products || data?.products || []
    return products.map((p: any) => mapNativeProduct(p))
  } catch (error) {
    console.error(`Failed to search native catalog for [${query}]:`, error)
    return []
  }
}

/** @deprecated Use native catalog functions; name kept for callers. */
export const fetchNativeCatalogProduct = fetchShopifyProduct
export const fetchNativeCatalogCollection = fetchShopifyCollection
export const searchNativeCatalogProducts = searchShopifyProducts
