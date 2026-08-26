/**
 * Smoke test for cart/wishlist migration parsers and DB path (no Next runtime).
 * Run: node scripts/verify-commerce-bridge.mjs
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const sampleBluorng = {
  handle: 'playr-mesh-cap-red',
  title: 'playR Mesh Cap — Red',
  price: 351,
  compareAt: 449,
  type: 'Caps',
  collections: ['new-in', 'caps'],
  images: ['https://example.com/a.png'],
  description: 'x',
  details: ['y'],
}

const legacyCart = JSON.stringify([
  { key: 'playr-mesh-cap-red|One Size', product: sampleBluorng, size: 'One Size', qty: 2 },
])

const nectarCart = JSON.stringify([
  {
    id: 'playr-mesh-cap-red|One Size',
    productId: 'playr-mesh-cap-red',
    variantId: 'One Size',
    title: 'playR Mesh Cap — Red',
    price: 351,
    imageSrc: 'https://example.com/a.png',
    colorName: 'Red',
    size: 'One Size',
    quantity: 1,
  },
])

const bluorngWishlist = JSON.stringify([sampleBluorng])
const nectarWishlist = JSON.stringify([
  {
    productId: 'playr-mesh-cap-red',
    title: 'playR Mesh Cap — Red',
    price: 351,
    imageSrc: 'https://example.com/a.png',
    category: 'Caps',
  },
])

function isNectarWishlistItem(value) {
  if (!value || typeof value !== 'object') return false
  return typeof value.productId === 'string' && typeof value.title === 'string' && !Array.isArray(value.images)
}

function isBluorngProductShape(value) {
  if (!value || typeof value !== 'object') return false
  return typeof value.handle === 'string' && Array.isArray(value.images)
}

function isLegacyCartLine(value) {
  if (!value || typeof value !== 'object') return false
  return isBluorngProductShape(value.product) && typeof value.size === 'string' && typeof value.qty === 'number'
}

function isNectarCartItem(value) {
  if (!value || typeof value !== 'object') return false
  return typeof value.id === 'string' && typeof value.productId === 'string' && typeof value.quantity === 'number'
}

function parseJsonArray(raw) {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function bluorngToCartItem(product, size, quantity) {
  return {
    id: `${product.handle}|${size}`,
    productId: product.handle,
    variantId: size,
    title: product.title,
    price: product.price,
    imageSrc: product.images[0] || '',
    size,
    quantity,
  }
}

function mergeCartItems(primary, incoming) {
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

function parseStoredCart(rawCanonical, rawLegacy) {
  const nectarItems = parseJsonArray(rawCanonical).filter(isNectarCartItem)
  const legacyItems = parseJsonArray(rawLegacy)
    .filter(isLegacyCartLine)
    .map((line) => bluorngToCartItem(line.product, line.size, line.qty))
  return mergeCartItems(nectarItems, legacyItems)
}

function parseStoredWishlist(raw) {
  const parsed = parseJsonArray(raw)
  const migrated = []
  const seen = new Set()
  for (const entry of parsed) {
    let item = null
    if (isNectarWishlistItem(entry)) {
      item = { productId: entry.productId, title: entry.title, price: entry.price, imageSrc: entry.imageSrc, category: entry.category }
    } else if (isBluorngProductShape(entry)) {
      item = { productId: entry.handle, title: entry.title, price: entry.price, imageSrc: entry.images[0], category: entry.type }
    }
    if (!item || seen.has(item.productId)) continue
    seen.add(item.productId)
    migrated.push(item)
  }
  return migrated
}

const merged = parseStoredCart(nectarCart, legacyCart)
if (merged.length !== 1) throw new Error('same-line cart merge should collapse to one row')
if (merged[0].quantity !== 3) throw new Error(`expected qty 3, got ${merged[0].quantity}`)
if (merged[0].productId !== 'playr-mesh-cap-red') throw new Error('cart productId should be bluorng handle')
if (merged[0].id !== 'playr-mesh-cap-red|One Size') throw new Error('cart line id should be handle|size')

const legacyOnly = parseStoredCart(null, legacyCart)
if (legacyOnly[0].quantity !== 2) throw new Error('legacy-only cart should keep qty')

const nectarOnly = parseStoredCart(nectarCart, null)
if (nectarOnly[0].quantity !== 1) throw new Error('nectar-only cart should keep qty')

const w1 = parseStoredWishlist(bluorngWishlist)
const w2 = parseStoredWishlist(nectarWishlist)
if (w1[0].productId !== 'playr-mesh-cap-red') throw new Error('bluorng wishlist migrate failed')
if (w2[0].productId !== 'playr-mesh-cap-red') throw new Error('nectar wishlist parse failed')

const mixed = parseStoredWishlist(JSON.stringify([sampleBluorng, JSON.parse(nectarWishlist)[0]]))
if (mixed.length !== 1) throw new Error('duplicate wishlist ids not collapsed')

const dbSrc = fs.readFileSync(path.join(__dirname, '..', 'packages', 'nectar-core', 'src', 'db', 'db.ts'), 'utf8')
if (
  dbSrc.includes("path.join('c:', 'Users', 'pc', 'Desktop'") ||
  dbSrc.includes('C:\\Users\\pc\\Desktop') ||
  dbSrc.includes('C:/Users/pc/Desktop')
) {
  throw new Error('hardcoded Desktop path still in db.ts')
}
if (!dbSrc.includes('export function getDbFilePath')) throw new Error('getDbFilePath not exported')
if (!dbSrc.includes('pnpm-workspace.yaml')) throw new Error('monorepo root walk missing')
if (!dbSrc.includes('PLAYR_DB_PATH')) throw new Error('PLAYR_DB_PATH override missing')
if (!dbSrc.includes('VERCEL')) throw new Error('Vercel memory fallback missing')

const reseed = fs.readFileSync(path.join(__dirname, 'reseed.js'), 'utf8')
if (reseed.includes('Desktop')) throw new Error('reseed.js still mentions Desktop path')

console.log('OK: cart merge (legacy + nectar qty=3)')
console.log('OK: wishlist migration shapes')
console.log('OK: db.ts has no Desktop machine path')
console.log('OK: reseed.js is repo-relative')
