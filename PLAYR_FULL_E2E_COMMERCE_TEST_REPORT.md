# PLAYR Full E2E Commerce Test Report

**Date:** 2026-08-26  
**Canonical repo:** `C:\Users\pc\Downloads\playr-frontend\playr-frontend`  
**No commit. No push. No merge. No application code changes during this test.**

---

## Executive Verdict

**FAIL**

Storefront cart/wishlist wiring on the Downloads UI bible works on one localStorage cart (`playr_cart`). A local JSON order was created (`PR-652295`). That is **not** a three-system pass.

NECTAR production is not connected. Unicommerce is not present in this repository. Checkout success alone does not meet the stated success condition:

```text
PLAYR → ORDER CREATED → NECTAR → UNICOMMERCE
```

---

## Current Code Audit

Uncommitted work reviewed as-is. No extra feature edits.

### Modified application files

| File | What changed | Why | UI preserved? | Regression risk | Safe to test? | Unnecessary? |
| ---- | ------------ | --- | ------------- | --------------- | ------------- | ------------ |
| `apps/playr/src/components/bluorng/CartContext.tsx` | Dropped own `playr_cart_items` store. Adapter over `useCommerce()`. Maps Bluorng lines ↔ Nectar `CartItem`. | One cart. | Yes. Same `useCart()` API for CartDrawer/ProductCard/ProductView. | Line id now `handle\|size`. Wishlist toast still same copy. | Yes | No |
| `apps/playr/src/components/commerce/CommerceProvider.tsx` | Canonical hydrate/persist. Merges legacy cart. Exposes `isHydrated`. Removed Nectar `CartDrawer` overlay. | Stop dual drawers. Persist nectar shape. | Yes. Bluorng drawer remains. | First paint empty until hydrate. Cart not cleared after order (pre-existing pattern). | Yes | No |
| `apps/playr/src/lib/commerce-bridge.ts` | **New.** Parse/merge/migrate helpers. | Mapping layer. | N/A (no UI) | Mixed wishlist arrays migrate in place; no silent wipe. | Yes | No |
| `apps/playr/src/components/account/AccountProvider.tsx` | Demo seed uses `addToWishlist` after hydrate instead of writing `playr_wishlist` itself. | Stop second wishlist writer. | Yes | Seeds Nectar demo SKUs only for `demo@playr.in` when wishlist empty. | Yes | No |
| `apps/playr/src/app/account/wishlist/page.tsx` | Move-to-bag id `productId\|One Size`. | Match Bluorng line ids. | Markup unchanged | Hardcoded One Size if account items had other sizes. | Yes | No |
| `apps/playr/src/components/auth/LoginModal.tsx` | `signIn('credentials')` + `/api/register`. Error `<p role="alert">`. | Modal previously closed without auth. | Layout/copy same except error line + disabled submit. | Google still `onClose` only (OAuth out of scope). | Yes | No |
| `apps/playr/src/components/bluorng/Header.tsx` | Session → `/account`, else modal. | Session routing. | Icon/layout unchanged | Logout `callbackUrl: "/"` can leave port 3001 (see Errors). | Yes | Debatable; functional, not visual |
| `apps/playr/src/components/layout/MobileNavDock.tsx` | Same session routing. | Match Header. | Unchanged | Same logout/port issue | Yes | Same as Header |
| `apps/playr/src/app/collections/[slug]/page.tsx` | JSON-LD `CollectionPage` script. | Phase 8, non-visual | `CollectionView` unchanged | None observed | Yes | Optional |
| `packages/nectar-core/src/db/db.ts` | Removed Desktop `C:\Users\pc\Desktop\playR\db_store.json` fallback. Repo-relative `getDbFilePath()`. | Portability | N/A | Vercel still uses `cwd/../../db_store.json` then memory | Yes | No |

### Not modified (reviewed)

| File | Note |
| ---- | ---- |
| `ProductCard` / `ProductView` / `CartDrawer` | Still call `useCart()`. No UI change. |
| `/cart` / `/checkout` | Still `useCommerce()`. Cart page Checkout is `<Link href="/checkout">`. Drawer Check out skips `/cart` and goes `/checkout`. |
| `/wishlist` | Bluorng wishlist UI over adapter. |

### Untracked reports / helpers

- `PLAYR_CATALOG_SOURCE_ANALYSIS.md`
- `PLAYR_FUNCTIONAL_COMPLETION_REPORT.md`
- `scripts/verify-commerce-bridge.mjs`
- this file

### Audit problems (documented, not fixed)

1. `CartDrawer` “Check out” routes to `/checkout`, not `/cart`.
2. Cart is not cleared after order (`playr_cart` still held both caps on success page).
3. `/cart` first paint empty until hydrate.
4. Bluorng vs Nectar catalogs still unmapped.
5. `AccountProvider` demo SKUs (`prod_pro_tee`) are not Bluorng handles.
6. LoginModal Google button still closes only.

---

## Environment

| Item | Value |
| ---- | ----- |
| Canonical repo | `C:\Users\pc\Downloads\playr-frontend\playr-frontend` |
| SHA | `98f864455366933442d778da5034d5ddbf2561a3` |
| Branch | `main` (no commit, no push) |
| App port | **3001** — title `playR \| Luxury Sportwear & Performance Gear` |
| Port 3000 | **StreetplayR \| Enter The Play** — not tested as PlayR |
| Port 3005 | Down (`NEXT_PUBLIC_NECTAR_BFF_URL` in `.env.local` still points here) |
| Payment mode | **COD mock** (`setTimeout` 1500ms then `POST /api/orders`). `NEXT_PUBLIC_RAZORPAY_KEY` is a mock string. **Not production Razorpay. No real charge.** |
| NECTAR environment | Local `packages/nectar-core` + JSON file BFF (`db_store.json`) + public Shopify scrape. Tenant client default `https://api.nectar.local` (DNS fail). |
| Unicommerce environment | **None.** Zero code/config matches. |

No secrets in this report.

---

## NECTAR

**REAL NECTAR CONNECTED: NO**

Evidence:

| Check | Result |
| ----- | ------ |
| What “NECTAR” is here | `packages/nectar-core` library inside this monorepo. `NectarCommerce` = Shopify public JSON + `getDbProducts()`. Orders = `createDbOrder()` → `db_store.json`. Analytics = `console.log`. Events = `NectarTenantClient.post('/api/events/purchase.completed')`. |
| External NECTAR host | `https://api.nectar.local` — DNS fail: `The remote name could not be resolved`. |
| Configured BFF URL | `.env.local` `NECTAR_CORE_API_URL` / `NEXT_PUBLIC_NECTAR_BFF_URL` = `http://localhost:3005`. Port 3005 not running. |
| `POST http://localhost:3001/api/events/purchase.completed` | **404** (this Next app has no events ingest route). |
| Order write path | `POST /api/orders` 200 → local JSON DB. Not an external NECTAR tenant API. |
| Wallet/rewards during checkout | `GET /api/loyalty/users/.../wallet` and `/rewards` on **3001** (same JSON BFF). |

**REAL NECTAR SERVICE NOT CONNECTED**

Do not treat `db_store.json` as NECTAR production.

---

## Test Product

**Not created.**

Creating `PLAYR E2E TEST PRODUCT` / SKU `PLAYR-E2E-001` / ₹5 would require editing `bluorng-data.ts` (code change, forbidden this phase) or hand-editing `db_store.json` (unsafe, and that catalog is not what Home/PDP render). Bluorng handles do not map to Nectar DB SKUs (`PR-PRO-TEE-M`, etc.).

**Used instead (authoritative Bluorng UI catalog):**

| Field | Product A | Product B |
| ----- | --------- | --------- |
| Name | playR Mesh Cap — Red | playR Mesh Cap — Maroon |
| Handle / ID | `playr-mesh-cap-red` | `playr-mesh-cap-maroon` |
| Price | ₹351 (compare ₹449) | ₹351 |
| SKU | **None in Bluorng data.** Order stored `productId` handle only. | same |
| Source | `apps/playr/src/lib/bluorng-data.ts` | same |
| Stock | Static catalog; no live inventory decrement | same |

Qty math tested against ₹351, not ₹5: 1→351, 2→702, 3→1053, 2→702.

---

## Journey Results

| Step | Result | Evidence |
| ---- | ------ | -------- |
| Homepage | PASS | `http://localhost:3001/` title playR Luxury Sportwear. Latest drop + hero. |
| Product exploration | PASS | Mesh caps, Orcas hats, goggles visible. |
| Collection | PASS | `/collections/caps` title Caps & Headwear. Cards match Bluorng. |
| PDP | PASS | `/products/playr-mesh-cap-red`. ProductView: S/M, M/L, One Size, Add to Bag, Buy Now. |
| Add to cart | PASS | Add to Bag → `Your bag (1)`. `playr_cart` id `playr-mesh-cap-red\|S/M`, price 351. `playr_cart_items` null. |
| Quantity | PASS (₹351 SKU) | + → bag (2) estimated **RS. 702**. + → bag (3) **RS. 1,053**. − → bag (2) **RS. 702**. |
| Remove | PASS | Remove → `Your bag (0)`, `playr_cart` `[]`, empty copy. |
| Add second item | PASS | Re-add Red + Quick add Maroon. Two lines. Estimated **RS. 702**. |
| Side cart | PASS* | Close/reopen kept both titles. *Drawer sits past CSS x=2123 vs innerWidth 1920 (Lenis). Qty clicks used real `.qty` / Remove buttons. |
| Cart page | PASS after hydrate | First paint `YOUR BAG IS LIGHT`. After hydrate: `Your Cart (2 items)` Red S/M + Maroon One Size. |
| Checkout | PASS (from `/cart`) | Order summary both caps, subtotal **₹702**, total **₹702**, drawer bag (2). |
| Customer details | PASS | Seeded address B-12 Green Park… selected. Email prefilled from session. |
| Authentication | PASS WITH ISSUES | Checkout used existing session (`user@playr.in` / `real_usr_8f92a`). Account showed Welcome. Logout `signOut({ callbackUrl: "/" })` then landed on **`http://localhost:3000/home` StreetplayR**. Login-modal fail/success not re-run after that redirect. Prior session: bad password stays open; good login closes. |
| Payment | PASS (mock COD) | `PAYMENT MODE = COD mock`. Not Razorpay production. Button showed `Processing...`. |
| Order creation | PASS (local JSON only) | Success URL ` /checkout/success?orderId=PR-652295`. `POST /api/orders` 200. |
| NECTAR | FAIL | `NECTAR = NOT VERIFIED / NOT CONNECTED` |
| Unicommerce | FAIL | `UNICOMMERCE = NOT VERIFIED / NOT CONNECTED` |

---

## Cart Consistency

At qty/add/remove and at checkout:

| Surface | State |
| ------- | ----- |
| `playr_cart` | Red `playr-mesh-cap-red\|S/M` qty 1 @ 351 + Maroon `playr-mesh-cap-maroon\|One Size` qty 1 @ 351 |
| CartDrawer | `Your bag (2)`, titles match, estimated **RS. 702** |
| `/cart` (after hydrate) | `Your Cart (2 items)`, Color/Size match |
| `/checkout` | Order Summary same two lines, **₹702** |

**Drawer = Cart page = Checkout** for this order. One canonical key: `playr_cart`. Legacy `playr_cart_items` absent.

Not a desync of two stores. First-paint empty on `/cart` is hydrate, not a second cart.

Cart **not cleared** after `PR-652295` (success page still bag (2)). That is leftover client state, not dual stores.

---

## NECTAR Reconciliation

| Field | Storefront | NECTAR | Match |
| ----- | ---------- | ------ | ----- |
| Order/reference ID | PR-652295 | n/a | NO |
| Customer | session user id `real_usr_8f92a` | n/a | NO |
| SKU | handles `playr-mesh-cap-red`, `playr-mesh-cap-maroon` (no Bluorng SKU field) | n/a | NO |
| Quantity | 1 + 1 | n/a | NO |
| Unit price | 351 + 351 | n/a | NO |
| Total | 702 | n/a | NO |
| Payment status | COD pending | n/a | NO |
| Order status | processing | n/a | NO |

Local JSON (`GET /api/orders/PR-652295` and `db_store.json` `ord_7zsbglt`) matches storefront. That is **not** NECTAR.

**NECTAR = NOT VERIFIED / NOT CONNECTED**

---

## Unicommerce Reconciliation

No Unicommerce client, env, channel, facility, or SKU map in this repo.

| Field | PlayR | NECTAR | Unicommerce | Match |
| ----- | ----- | ------ | ----------- | ----- |
| Order reference | PR-652295 | — | — | NO |
| SKU | handles only | — | — | NO |
| Quantity | 1+1 | — | — | NO |
| Price | 351 | — | — | NO |
| Customer | local user id | — | — | NO |
| Shipping | seeded Delhi address | — | — | NO |
| Payment mode | cod | — | — | NO |
| Total | 702 | — | — | NO |

**UNICOMMERCE = NOT VERIFIED / NOT CONNECTED**

---

## Errors

Meaningful only:

- `POST /api/events/purchase.completed` on 3001 → **404**. Event publisher targets `https://api.nectar.local` which does not resolve. Fail is swallowed so UX still shows success.
- Cart “You Might Also Like” images: `upstream image response failed` **403** from `lh3.googleusercontent.com` (polo placeholders, not Bluorng PDP images).
- NextAuth `[NEXTAUTH_URL]` warning. Logout with `callbackUrl: "/"` left 3001 and opened **StreetplayR on :3000**.
- `/cart` empty on first paint.
- Account dashboard **No orders found** after `PR-652295` existed in JSON DB (identity/orders UI not wired to that order list).
- Side cart `position` past viewport (x≈2123 vs 1920) under Lenis. Functional buttons still worked via DOM click.

Ignored: Node engine warning `wanted >=20 <23`, current v24.

---

## Blockers

1. **Three-system pass is blocked:** no live NECTAR, no Unicommerce.
2. **₹5 E2E SKU not created:** would need catalog/code mutation. Forbidden this freeze.
3. **Do not use Razorpay radio** with current mock key: code path loads Razorpay.js instead of the demo modal (`key !== 'rzp_test_mock'`). COD/credit-card fallback is the safe mock.

Not blockers for local cart unification testing.

---

## Final Answer

### Is NECTAR actually working?

**No.** This app uses in-repo `nectar-core`, a JSON BFF, and a Shopify scrape. External NECTAR (`api.nectar.local`, `:3005` BFF) is down / unresolved.

### Did the order reach NECTAR?

**No.** Order `PR-652295` is in local `db_store.json` / `GET /api/orders/PR-652295` only.

### Did the order reach Unicommerce?

**No.** No integration exists in this repository.

### Did the full customer journey reach successful checkout?

**Yes, locally.** Homepage → collection → PDP → cart qty/remove/re-add/second item → `/cart` → checkout → COD mock → success `PR-652295`, total ₹702, both caps.

### Is the current PlayR checkout flow production-ready?

**No.** Mock payment, no gateway, no NECTAR, no Unicommerce, cart not cleared after order, logout can leave the canonical origin, catalog IDs are Bluorng handles not warehouse SKUs.

---

## Git Status (end of test)

- Branch: `main`
- HEAD: `98f864455366933442d778da5034d5ddbf2561a3`
- Commit: none
- Push: none
- Merge: none

Same 9 modified files as freeze. Untracked now includes `PLAYR_FULL_E2E_COMMERCE_TEST_REPORT.md`.

---

*End of report.*
