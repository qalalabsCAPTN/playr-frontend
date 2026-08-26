# PLAYR E2E Blocker Fix Report

Canonical repo: `Downloads/playr-frontend/playr-frontend`  
HEAD at start: `98f864455366933442d778da5034d5ddbf2561a3`  
App under test: `http://localhost:3001`  
Date: 2026-08-26

No commit. No push. No merge.

---

## 1. Bugs Found

1. **Cart not cleared after successful order.** Success page still showed bag contents (example: `PR-652295` placed, bag still 2 items).
2. **Logout left PlayR.** `signOut({ callbackUrl: "/" })` resolved against NextAuth’s default origin `http://localhost:3000` (StreetplayR), not the PlayR process.
3. **Account showed “No orders found”** while the order existed in the local JSON store under the logged-in user id.
4. **Razorpay SDK could load in local/dev** whenever `NEXT_PUBLIC_RAZORPAY_KEY` was not exactly `rzp_test_mock`. `.env.local` used `mock_razorpay_key`. `verifyPaymentSignatureAction` also treated `NODE_ENV === 'development'` as a valid signature.

---

## 2. Root Cause

### Cart

`CheckoutProvider.submitCheckout` navigated to `/checkout/success` after `POST /api/orders` succeeded. It never called a cart-clear. Canonical store is `playr_cart` via `CommerceProvider`. Success page still hydrated the previous lines.

### Logout

NextAuth v4, when `NEXTAUTH_URL` is unset, defaults `baseUrl` to `http://localhost:3000`. Relative `callbackUrl: "/"` becomes StreetplayR. Local cookies are host-only (no port), so sign-out against `:3000` also fights the PlayR session.

### Account orders

Checkout writes `POST /api/orders` → `createDbOrder` with `userId = session.user.id`.

Account read `identityAdapter.getOrders(userId)`, and on the client that adapter called `NectarTenantClient` at `NEXT_PUBLIC_NECTAR_API_URL || 'https://api.nectar.local'`. That host does not resolve. Catch returned `[]`. `getProfile` fell back to `DemoConfig` (also named Aayush), so the dashboard looked logged-in with an empty order list.

`MockAccountService.getOrders` already used same-origin `/api/identity/users/${userId}/orders` (the store checkout writes). Account was on the wrong adapter path.

`AccountProvider` also fell back to `userId || "real_usr_8f92a"`.

### Payment

Mode was inferred from key string equality with `rzp_test_mock`. Any other key, including a mock placeholder or a live `rzp_live_` key, loaded `https://checkout.razorpay.com/v1/checkout.js`. Server verification OR’d `NODE_ENV === 'development'`. Webhook did the same.

---

## 3. Changes Made

Exact files touched for these four bugs:

| File | Why |
|---|---|
| `apps/playr/src/components/commerce/CommerceProvider.tsx` | Added `clearCart()` — sets `playr_cart` to `[]`, closes drawer. |
| `apps/playr/src/components/commerce/CheckoutProvider.tsx` | Clears cart only after `orderRes.ok` + persisted `displayId`. Payment uses explicit mode. Never loads Razorpay.js unless live mode. |
| `apps/playr/src/lib/payment-mode.ts` | **New.** `NEXT_PUBLIC_PAYMENT_MODE=mock\|test\|production`. Dev always mock/test. Production requires `NODE_ENV=production` + explicit `production` + `rzp_live_` key + real `RAZORPAY_SECRET`. |
| `apps/playr/src/app/actions/payment.ts` | Live Razorpay create/verify refused unless `isLiveRazorpayEnabled()`. Removed `NODE_ENV` signature bypass. Live API still not activated this phase. |
| `apps/playr/src/app/api/webhooks/payment/route.ts` | Invalid webhook signature always 400. No development bypass. |
| `apps/playr/src/lib/site-origin.ts` | **New.** PlayR origin = request origin in dev; `NEXTAUTH_URL` / `NEXT_PUBLIC_SITE_URL` in production. No hardcoded `:3001`. |
| `apps/playr/src/app/api/auth/[...nextauth]/route.ts` | Binds `NEXTAUTH_URL` to the origin serving this app in development. |
| `apps/playr/src/lib/auth.ts` | `redirect` callback keeps localhost PlayR ports; production stays on configured origin. |
| `apps/playr/src/app/account/layout.tsx` | `signOut({ callbackUrl: `${window.location.origin}/` })`. |
| `packages/nectar-core/src/adapters/identity.ts` | Browser reads same-origin `/api/identity/...` (same store as checkout). No DemoConfig Aayush fallback. |
| `apps/playr/src/components/account/AccountProvider.tsx` | No hardcoded `real_usr_8f92a`. Orders load even if loyalty/XP (nectar.local) fails. |
| `apps/playr/src/app/api/[[...path]]/route.ts` | `POST /api/orders` binds `userId` from session. `GET` profile/orders require same logged-in user. Logged-out → 401. |
| `packages/nectar-core/src/db/db.ts` | `getDbOrdersByUserId` newest-first. Does not overwrite. |
| `packages/nectar-core/src/commerce/account.ts` | Removed default `real_usr_8f92a` on mock account helpers. |
| `apps/playr/.env.example` | Documents `NEXT_PUBLIC_PAYMENT_MODE=mock` and NextAuth origin. Example key is no longer `rzp_live_`. |

Not redesigned: Header, Footer, ProductCard, ProductView, CartDrawer, CollectionView, Tailwind, copy.

Not started: NECTAR, Unicommerce, live Razorpay charges.

---

## 4. Cart Verification

Journey on `:3001`:

- PDP add Mesh Cap Red → bag 1
- Qty 1 → 2 → 3 → 2
- Remove → bag 0
- Add again + Mesh Cap Maroon
- Drawer: both lines, estimated total RS. 702
- `/cart` after hydrate: **Your Cart (2 items)**, subtotal ₹702, same `playr_cart`
- Checkout summary: both products
- After `PR-711626` persisted: `playr_cart = []`, bag **(0)** on success and on `/account`

Cart not cleared on abandon (left checkout with items before login). Cleared only after backend `201/ok`.

---

## 5. Account Order Verification

Mismatch was client identity adapter → `api.nectar.local`, not a missing row.

After fix, logged-in `user@playr.in` / `real_usr_8f92a`:

| Order | Total | Status | Source |
|---|---|---|---|
| `PR-711626` | ₹702 | processing | this run (Red + Maroon) |
| `PR-652295` | ₹702 | processing | prior E2E |
| `PR-99231` | ₹1299 | delivered | seed for same user |

UI: Welcome Aayush, **3 Orders**, recent purchases show `PR-711626` then `PR-652295`. Totals match. Multiple orders did not overwrite.

Logged-out `GET /api/identity/users/real_usr_8f92a/orders` → **401**. After logout, same 401. No other user’s list is shown.

---

## 6. Logout Verification

From `/account` → Logout.

- Session: `{}`
- Landed: `http://localhost:3001/`
- Title: `playR | Luxury Sportwear & Performance Gear`
- **Not** `localhost:3000`, **not** StreetplayR `/home`

Dev: auth route sets `NEXTAUTH_URL` to `req.nextUrl.origin`. Production: uses `NEXTAUTH_URL` or `NEXT_PUBLIC_SITE_URL` if set, else request origin. No hardcoded `localhost:3001`.

---

## 7. Payment Safety Verification

How mode is detected now:

| Mode | When |
|---|---|
| `mock` | Default. Always in `NODE_ENV !== 'production'`, unless explicit `test`. |
| `test` | `NEXT_PUBLIC_PAYMENT_MODE=test` and not a live production runtime. Still **no** Razorpay.js. Simulation modal only. |
| `production` | **All** of: `NODE_ENV=production`, `NEXT_PUBLIC_PAYMENT_MODE=production`, key starts with `rzp_live_`, `RAZORPAY_SECRET` is not a placeholder. |

This run:

- Method: **COD** (mock timeout, no gateway)
- `checkout.razorpay.com` scripts: **none**
- No real charge
- Live order create still throws even if someone later sets production flags — Razorpay API is not wired this phase
- `NODE_ENV=development` no longer auto-verifies signatures
- Webhook invalid signature no longer accepted in development

---

## 8. Full Journey Result

```
Homepage → PDP → Add → Qty 1/2/3/2 → Remove → Add again
→ Second product → Side cart → Cart page → Checkout
→ Login + customer details → COD (safe mock)
→ Order PR-711626 → Success → Cart empty
→ Account shows PR-711626 + prior orders
→ Logout → http://localhost:3001/ (PlayR)
```

**PASS**

Local storefront journey is internally consistent and safe. NECTAR and Unicommerce were not part of this phase.

---

## 9. Remaining Issues

Genuine only:

- `/cart` and checkout first paint can still flash empty until `CommerceProvider` hydrates from `playr_cart`. Data is correct after hydrate. Not a second store.
- Cart drawer can sit past the viewport under Lenis; DOM clicks still work. Visual, not this phase.
- `POST /api/events/purchase.completed` still 404s against `api.nectar.local`. Swallowed. Order still saves. Do not start NECTAR here.
- Account layout still renders the sidebar with a Logout control even when there is no session (empty main). Pre-existing, not a redesign this phase.
- Live Razorpay/CCAvenue are intentionally **not** activated.

---

## 10. Git Status

```
HEAD: 98f8644 (unchanged)
No commit
No push
No merge
No cherry-pick / rebase / reset
```

Uncommitted work includes prior cart-unification files plus this phase’s blocker fixes. New untracked helpers: `apps/playr/src/lib/payment-mode.ts`, `apps/playr/src/lib/site-origin.ts`. Report file: `PLAYR_E2E_BLOCKER_FIX_REPORT.md`.
