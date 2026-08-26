# PLAYR Functional Completion Report

**Repo (canonical):** `C:\Users\pc\Downloads\playr-frontend\playr-frontend`  
**Date:** 2026-08-26  
**Desktop repo:** not merged, not cherry-picked, not copied.

---

## Changes Made

| File | Why |
| ---- | --- |
| `apps/playr/src/lib/commerce-bridge.ts` | **New.** Maps Bluorng product/line shape ↔ Nectar `CartItem` / `WishlistItem`. Parses mixed `playr_wishlist` arrays and merges legacy `playr_cart_items` into `playr_cart` without dropping data. |
| `apps/playr/src/components/commerce/CommerceProvider.tsx` | Canonical store. Loads `playr_cart` + migrates `playr_cart_items`, writes nectar cart immediately, then deletes the legacy key. Parses mixed wishlist in place (`playr_wishlist`). Exposes `isHydrated`. |
| `apps/playr/src/components/bluorng/CartContext.tsx` | No longer owns localStorage. Visual adapter over `useCommerce()`: same `useCart()` API for CartDrawer, ProductCard, ProductView, Header, MobileNavDock, public wishlist. |
| `apps/playr/src/components/account/AccountProvider.tsx` | Demo-user wishlist seed no longer writes `playr_wishlist` itself. After commerce hydrate, seeds via `addToWishlist`. |
| `apps/playr/src/app/account/wishlist/page.tsx` | Move-to-bag line id aligned with Bluorng (`productId\|One Size`) so account wishlist and ProductCard share the same cart line. Markup unchanged. |
| `apps/playr/src/components/auth/LoginModal.tsx` | Same modal markup. Submit now calls `/api/register` (register tab) then `signIn('credentials')`. Failure stays open with existing error copy pattern. Google button still closes only (OAuth out of scope). |
| `apps/playr/src/components/bluorng/Header.tsx` | Account icon: session → `/account`, else login modal. No layout/copy/style change. |
| `apps/playr/src/components/layout/MobileNavDock.tsx` | Same session routing as Header. |
| `apps/playr/src/app/collections/[slug]/page.tsx` | Non-visual JSON-LD `CollectionPage` script. `CollectionView` unchanged. |
| `packages/nectar-core/src/db/db.ts` | Removed `path.join('c:', 'Users', 'pc', 'Desktop', 'playR', 'db_store.json')`. Repo-relative `getDbFilePath()` via `pnpm-workspace.yaml` walk, `PLAYR_DB_PATH`, Vercel memory fallback. |
| `PLAYR_CATALOG_SOURCE_ANALYSIS.md` | Phase 5 inspection only. Home/Collections not switched to live data. |
| `scripts/verify-commerce-bridge.mjs` | Smoke tests for cart merge, wishlist migration, Desktop-path absence. |

**Not changed (UI bible):** ProductCard, ProductView, CartDrawer, CollectionView, Footer, Home, bluorng-data, Tailwind/assets/copy/spacing.

---

## Cart Verification

**Canonical store:** `CommerceProvider` → localStorage key `playr_cart` (Nectar `CartItem[]`).

**Legacy:** `playr_cart_items` (Bluorng `{ product, size, qty }`) is read once, merged by line id `handle|size`, written into `playr_cart`, then removed.

**Flow (verified in browser on `http://localhost:3001`):**

1. ProductCard Quick add (`playR Mesh Cap — Red`) → `CartContext.addItem` → `bluorngToCartItem` → `CommerceProvider.addToCart`.
2. Bluorng CartDrawer opened: **Your bag (1)** then qty **+** → **Your bag (2)**.
3. Stored payload: `id: playr-mesh-cap-red|One Size`, `productId: playr-mesh-cap-red`, `price: 351`, `quantity: 2`. `playr_cart_items` = `null`.
4. `/cart` after hydrate: **playR Mesh Cap — Red**, Size One Size, Color Red.
5. `/checkout` after hydrate: Order Summary **playR Mesh Cap — Red**, **Red / One Size**, drawer **Your bag (2)**.

`/cart` and `/checkout` already used `useCommerce()`. They now see the same items ProductCard/ProductView put in.

---

## Wishlist Verification

**Canonical shape:** Nectar `WishlistItem` (`productId`, `title`, `price`, `imageSrc`, `category`) in `playr_wishlist`.

**Migration:** On load, Bluorng products (`handle` + `images[]`) convert to Nectar items. Duplicates collapse by `productId`. Existing nectar rows kept. **No `playr_wishlist_v2`** — in-place parse is enough and does not destroy data.

**Demo seed:** `AccountProvider` no longer bypasses the store. Empty wishlist for `demo@playr.in` is seeded through `addToWishlist` after `isHydrated`.

**Verified:**

- ProductView save → `playr_wishlist` nectar JSON for `playr-mesh-cap-red`.
- Public `/wishlist`: **MY WISHLIST (1)** same cap.
- `/account/wishlist`: **playR Mesh Cap — Red** after hydrate.
- ProductCard `isInWishlist(handle)` reads the same `productId`.

---

## Auth Verification

Login modal wired to existing NextAuth credentials (`apps/playr/src/lib/auth.ts`) and `POST /api/register`.

| Case | Result |
| ---- | ------ |
| Bad password | Modal stays open. Alert: `Invalid email or password.` |
| `user@playr.in` / `password` | Modal closes. Account icon → `/account`. Logout still on account layout. |
| `POST /api/register` | 200, user created (`func-054052@playr.in`). |
| Google button | Still `onClose` only. Google OAuth is in the do-not-touch list. |

`/login` and `/register` pages were already wired; not redesigned.

---

## PDP Verification

`apps/playr/src/app/products/[slug]/page.tsx` still fast-paths Bluorng SKUs to `ProductView` (static `bluorng-data`). Non-bluorng slugs still use `DefaultProductDetailPage` + `useCommerce()`.

Add-to-cart from ProductView uses `cart.addItem(product, size, quantity)` → canonical `CartItem` with handle, selected size, price, first image. Checkout received that line.

**No** replacement of Bluorng PDP data with Shopify/Nectar. Handles do not overlap DB slugs (`playr-mesh-cap-red` vs `pro-training-tee`). See catalog analysis.

---

## DB Portability

HEAD `getDbFilePath()` fell back to:

`path.join('c:', 'Users', 'pc', 'Desktop', 'playR', 'db_store.json')`

Now:

1. `PLAYR_DB_PATH` if set.
2. Existing `db_store.json` walking cwd / monorepo root (`pnpm-workspace.yaml`) / parents.
3. Else write/read `<repoRoot>/db_store.json`.
4. Vercel: if file missing, in-memory `INITIAL_DB_STATE` (existing `saveDbData` no-op).

**Runtime (this machine):** `getDbFilePath()` → `C:\Users\pc\Downloads\playr-frontend\playr-frontend\db_store.json`.

`scripts/reseed.js` already used `path.join(__dirname, '..', 'db_store.json')` (repo-relative). Unchanged.

No Desktop absolute path remains in `db.ts`.

---

## Catalog Source Analysis

Summary of `PLAYR_CATALOG_SOURCE_ANALYSIS.md` (re-verified 2026-08-26):

1. **Production presentation for this UI bible = Bluorng static catalog** (`bluorng-data.ts`, 25 products).
2. **NectarCommerce** = Shopify public JSON scrape + JSON DB merge. Not a tenant BFF.
3. **Shopify adapter** hits `playr.in` `.js` / `products.json` / suggest. Inventory is heuristic (`10` / `0`).
4. **bluorng-data** is curated Shopify CDN snapshots (caps, headwear, goggles, swim caps).
5. **Populated Bluorng collection slugs** include `new-in`, `caps`, `seattle-orcas`, `swimming`, `goggles`. Many nav slugs fall back to first 8 products.
6. **IDs do not map** Bluorng `handle` ↔ Nectar `slug`/`id`.
7. **Bluorng assets/copy stay authoritative** for Home / Collections / ProductView.
8. **Live source down:** Home/Collections still work (bundled). Shopify miss → empty then DB merge for Nectar paths only.

**Later adapter (not implemented):** keep `BluorngProduct` as the view model; optional fill only when handle matches and fields do not contradict; always fall back to static data.

Home and Collections were **not** modified.

---

## Newsletter (Phase 7)

`POST /api/newsletter` works. Test: `{"email":"verify-functional@playr.in"}` → 200, lead `source: newsletter`.

Bluorng Footer has **no** form. No UI field added.

(Port 3000 on this machine is a different app, StreetplayR. Canonical playR was verified on **3001**.)

---

## Collection JSON-LD (Phase 8)

`/collections/caps` HTML includes `application/ld+json` with `@type: CollectionPage`. `CollectionView` markup unchanged.

---

## UI Integrity

**No redesign.** No spacing/typography/color/hierarchy/animation/asset/copy changes to bible components.

Functional-only exceptions:

- Login modal: error `<p role="alert">` when credentials fail (required for failure verification; no new chrome).
- Header / MobileNavDock: Account click handler only.
- Collection route: JSON-LD `<script>` only.

If a later task needs a visible loading label on the modal submit button, stop and ask — current button copy stays `SIGN IN` / `CONTINUE`.

---

## Validation

| Command / check | Result |
| --------------- | ------ |
| `node scripts/verify-commerce-bridge.mjs` | OK: cart merge qty 3; wishlist migrate; no Desktop path; reseed repo-relative |
| `pnpm --filter playr type-check` | `tsc --noEmit` exit 0 |
| `npx tsx` `getDbFilePath()` | Downloads repo `db_store.json` |
| Browser `localhost:3001` ProductCard → drawer → qty+ → `/cart` → `/checkout` | Same cap, qty 2, price 351 |
| PDP ProductView + public `/wishlist` + `/account/wishlist` | Same `playr-mesh-cap-red` |
| Login modal fail / success / Account → `/account` | Pass |
| `POST /api/newsletter` | 200 |
| `POST /api/register` | 200 |
| `GET /collections/caps` | JSON-LD present |
| Linter on touched TS/TSX | No issues |

First paint of `/cart`, `/checkout`, `/wishlist` is empty until client hydrate (same pre-existing localStorage pattern). After hydrate, canonical state appears. Not a second cart.

---

## Remaining Issues

Real leftovers only:

1. **Google** in the login modal still closes the modal. Production Google OAuth is explicitly out of this phase.
2. **Hydration flash:** cart/wishlist pages empty for one paint. Pre-existing; fixing would need a loading shell (visual). Not done.
3. **`/cart` header** uses `cartItems.length` (lines), drawer uses summed qty. Pre-existing. Not restyled.
4. **Account wishlist image links** still hardcode `/products/pro-training-tee`. Pre-existing markup. Not changed.
5. **Catalog:** Bluorng handles ≠ Nectar/Shopify IDs. Live Home/Collections swap is **not** safe yet.
6. **Production hardening** (Razorpay, hashing, OTP, admin auth, inventory, middleware, sitemap, Stripe) remains a later phase.

---

## Git Status

- **Branch:** `main`
- **HEAD:** `98f864455366933442d778da5034d5ddbf2561a3`
- **Remote:** up to date with `origin/main` (no push)
- **Commit:** none created
- **Merge / cherry-pick / rebase / reset:** none

**Modified (unstaged):**

- `apps/playr/src/app/account/wishlist/page.tsx`
- `apps/playr/src/app/collections/[slug]/page.tsx`
- `apps/playr/src/components/account/AccountProvider.tsx`
- `apps/playr/src/components/auth/LoginModal.tsx`
- `apps/playr/src/components/bluorng/CartContext.tsx`
- `apps/playr/src/components/bluorng/Header.tsx`
- `apps/playr/src/components/commerce/CommerceProvider.tsx`
- `apps/playr/src/components/layout/MobileNavDock.tsx`
- `packages/nectar-core/src/db/db.ts`

**Untracked:**

- `PLAYR_CATALOG_SOURCE_ANALYSIS.md`
- `PLAYR_FUNCTIONAL_COMPLETION_REPORT.md`
- `apps/playr/src/lib/commerce-bridge.ts`
- `scripts/verify-commerce-bridge.mjs`

---

*End of report.*
