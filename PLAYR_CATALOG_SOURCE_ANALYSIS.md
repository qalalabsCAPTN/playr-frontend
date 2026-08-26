# PLAYR Catalog Source Analysis

**Date:** 2026-08-26 (re-verified against current source; Home/Collections still untouched)  
**Repo:** `C:\Users\pc\Downloads\playr-frontend\playr-frontend`  
**Status:** Inspection only. Home and Collections were **not** switched to live Nectar/Shopify data.

---

## 1. Intended production catalog source

There are **three** catalog layers in this repository. They are not the same catalog.

| Layer | What it is | Used by current UI bible |
| ----- | ---------- | ------------------------ |
| Bluorng static catalog | `apps/playr/src/lib/bluorng-data.ts` — 25 products with Shopify CDN image URLs, copy, prices, collection membership | **Yes.** Home, collections, bluorng PDP, ProductCard, CartDrawer suggestions |
| JSON file DB | `packages/nectar-core/src/db/db.ts` `DEFAULT_PRODUCTS` — 8 seeded SKUs (tees, jerseys, shorts, polo, paddle, kitbag) | Nectar PDP fallback, `/api/products`, admin, `NectarCommerce` merge |
| Shopify scrape | `packages/nectar-core/src/adapters/shopify.ts` fetches `https://playr.in` `.js` / `products.json` / search | `NectarCommerce.getCollection` / `getProduct` / `searchProducts` |

**UI bible intent (from code and `CLAUDE.md`):** Bluorng assets, copy, prices, and collection handles are the storefront presentation source. Comment in `bluorng-data.ts`: “pulled from the playR Shopify store (full image galleries)” — meaning **curated snapshots**, not a live adapter.

**NECTAR intent (from env example and adapters):** A future tenant BFF. The live app does **not** call `NECTAR_CORE_API_URL`. `NectarCommerce` is a local merge of JSON DB + public Shopify JSON.

**Conclusion:** Production presentation for the current Downloads UI is **Bluorng static data**. Live Shopify/Nectar is an alternate storefront data path still used by non-bluorng PDPs (`/products/[slug]` when the slug is **not** in `bluorng-data`). Do not treat Shopify scrape as automatically authoritative for Home/Collections.

---

## 2. What `NectarCommerce` actually returns

File: `packages/nectar-core/src/commerce/index.ts`

### `getCollection(slug)`

1. `fetchShopifyCollection(slug)` from `playr.in`.
2. If empty/fail, retries collection `'all'` (`/products.json`).
3. Merges JSON DB products (`getDbProducts` / `GET /api/products`).
4. Filters DB rows by `product.category` vs slug (except `all`, `new-arrivals`, `new`).
5. Returns `{ title, productCount, products }` where `products` is `Product[]` (nectar shape: `id`, `slug`, `title`, `price`, `imageSrc`, `variants`, `gallery`, …).

It does **not** return `BluorngProduct` (`handle`, `images[]`, `details[]`, `type`, `collections[]`).

### `getProduct(slug)`

1. JSON DB by slug.
2. Else `fetchShopifyProduct(slug)` → `https://playr.in/products/${slug}.js`.
3. Else DB again. Null if all miss.

### `getRelatedProducts` / `searchProducts`

Collection-all shuffle / Shopify suggest + DB title/description match.

**Not production-ready NECTAR microservices.** Demo-grade storefront adapter.

---

## 3. What the Shopify adapter actually fetches

File: `packages/nectar-core/src/adapters/shopify.ts`

| Function | URL |
| -------- | --- |
| Product | `https://playr.in/products/${slug}.js` |
| Collection | `https://playr.in/collections/${slug}/products.json?limit=250` |
| Collection `all` / `new-arrivals` / empty slug | `https://playr.in/products.json?limit=250` |
| Search | `https://playr.in/search/suggest.json?q=…&resources[type]=product` |

Mapping notes:

- Prices: Shopify cents vs string handling is heuristic (`rawPrice / 100`).
- Inventory: `v.available !== false ? 10 : 0` — **not real stock counts**.
- `loyaltyPoints` always `0` in the mapper.
- Cache: `next: { revalidate: 3600 }`.
- 404 collection falls back to all products.

This is a **public storefront scrape** of playr.in, not a private Admin API and not NECTAR.

---

## 4. What `bluorng-data.ts` contains

- `BluorngProduct`: `handle`, `title`, `price`, `compareAt`, `type`, `collections`, `images[]`, `description`, `details[]`, optional `soldOut`.
- **25 products**, Shopify CDN `cdn.shopify.com/s/files/1/0679/5939/0427/files/…`.
- Types: Caps, Headwear, Goggles, Swim Caps.
- `collections` map: many nav slugs (apparels, sports, clubs, etc.), most of which have **no matching products** and then `getCollectionProducts` falls back to `products.slice(0, 8)`.
- Helpers: `getProduct(handle)`, `getCollectionProducts(handle)`, `formatPrice` (`RS. …`), `stories`, `banners`.

This is the **authoritative visual catalog** for the bible UI.

---

## 5. Valid collection slugs

### Bluorng product membership (actually populated)

`new-in`, `caps`, `seattle-orcas`, `swimming`, `goggles`, plus `all-products` / `collection` (all 25).

Product `collections` arrays also use those keys. `getCollectionProducts` additionally matches `type` and title.

### Bluorng `collections` title map (nav + empty-fallback slugs)

Includes (non-exhaustive): `all-products`, `new-in`, `bottomwear`, `suit`, `topwear`, `innerwear`, equipment slugs (`paddle`, `band`, `bag`, …), sports (`cricket`, `swimming`, `goggles`, `swim-caps`, …), brands (`playr`, IPL/MLC club slugs), `kids`.

Many of these **do not** have dedicated SKUs in the static array; the helper returns the first 8 products so the grid is never empty.

### Nectar / Shopify / DB

DB slugs: `pro-training-tee`, `csk-match-jersey`, `performance-shorts`, `rr-match-jersey`, `mi-match-jersey`, `premium-performance-polo`, `pro-spike-paddle`, `champ-cricket-kitbag`.

Shopify: whatever exists on playr.in (`premium-polos`, `new-arrivals`, etc.). **Not aligned** with bluorng nav (`new-in` vs `new-arrivals`).

---

## 6. Do product IDs / handles map cleanly?

**No.**

| Bluorng `handle` | Nectar DB `slug` | Overlap |
| ---------------- | ---------------- | ------- |
| `playr-mesh-cap-red`, `seattle-orcas-match-hat`, `goggles-performance-neon-orange`, … | `pro-training-tee`, `csk-match-jersey`, … | **Zero shared identifiers** in source |

Possible later mapping: same Shopify `handle` if live `playr.in/products/{bluorngHandle}.js` exists. That is **unverified at runtime** in this analysis and must not drive a silent PDP swap.

Cart unification uses **bluorng `handle` as `CartItem.productId`**. Checkout therefore receives the handle the UI showed, not `prod_pro_tee`.

---

## 7. Are Bluorng assets / copy supposed to remain authoritative?

**Yes, for the UI bible.** Replacing Home/Collections/ProductView with Nectar/Shopify payloads would change images, titles, prices, and copy — forbidden unless a later adapter maps live rows **into** existing `BluorngProduct` props without visual drift.

Nectar PDP (`DefaultProductDetailPage`) remains for **non-bluorng slugs only** (jerseys, tees, etc.).

---

## 8. What happens when the live source is unavailable?

| Source | Failure mode |
| ------ | ------------ |
| Bluorng static | Always available (bundled). |
| Shopify fetch | Adapter logs, returns `[]` / `null`. `getCollection` falls back to `'all'` then still merges DB. |
| JSON DB file | Seeded `INITIAL_DB_STATE` if missing; Vercel write fails → in-memory. |
| `api.nectar.local` tenant client | Unused by catalog pages. Event publisher swallows errors. |

Home/Collections today **do not depend** on Shopify uptime.

---

## Safe adapter approach (later — not implemented)

Do **not** replace `page.tsx` / `CollectionView` / `ProductView` markup.

If live data is required later:

1. Keep `BluorngProduct` as the view model.
2. Optional fetch: `NectarCommerce.getProduct(handle)` only to fill **missing** fields (e.g. extra gallery URLs) when `handle` matches Shopify and payloads do not contradict bluorng price/title/image.
3. Collection: map nectar `Product` → `BluorngProduct` **only** when every required UI field is present; otherwise keep static list.
4. Slug alias table: `new-in` ↔ `new-arrivals` must be explicit, not guessed.
5. Offline: always fall back to `bluorng-data.ts`.
6. Never overwrite `soldOut`, `details`, or `formatPrice` from scrape inventory heuristics (`10` units).

**Until that alias table and field-diff QA exist, Home and Collections stay static.**

---

## Newsletter API (Phase 7 — no UI)

`POST /api/newsletter` in `apps/playr/src/app/api/[[...path]]/route.ts` calls `createDbLead({ name, email, source: 'newsletter' })` and writes JSON DB `leads`.

Bluorng Footer has **no** form. Unused `apps/playr/src/components/layout/Footer.tsx` still posts to this API. **No Footer field added.**

---

*End of catalog analysis.*
