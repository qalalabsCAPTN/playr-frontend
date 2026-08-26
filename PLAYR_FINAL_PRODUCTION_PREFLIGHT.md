# PLAYR — Final Production Preflight

**Date:** 2026-08-26  
**Repo inspected:** `C:\Users\pc\Downloads\playr-frontend\playr-frontend`  
**Constraint:** inspect only. No paid order. No production order. No catalog/Unicommerce writes. No app source change. No Vercel write. No commit. No push. No secrets in this file.

**Verdict:** **NO-GO**

---

## 1. New NECTAR deployment

| Role | URL |
| ---- | --- |
| **Canonical (this preflight)** | `https://nectar-api-1081952187019.asia-south1.run.app` |
| Previous (do not treat as canonical) | `https://nectar-api-368523757732.asia-south1.run.app` |

The old host `/health` now returns **HTTP 404** (Google “Page not found”). It is not the live NECTAR API.

PlayR storefront code does **not** call `NECTAR_API_URL`. Event emit uses `NEXT_PUBLIC_NECTAR_API_URL` or fallback `https://api.nectar.local`, path `/api/events/purchase.completed`, header `x-brand-id` only.

The HMAC `/v1/events` client lives in StreetplayR (`C:\Users\pc\Desktop\streetplayr - open code\lib\nectar\client.ts`), not in this PlayR repo.

---

## 2. Health

Direct probes of the **new** URL (2026-08-26, no credentials sent):

| Request | HTTP | Body (safe) |
| ------- | ---- | ----------- |
| `GET /` | **404** | Next.js 404 HTML |
| `GET /health` | **200** | `status=healthy`, `service=nectar-api`, `environment=production`, `database=ok` |
| `GET /api/health` | **200** | same payload |
| `GET /v1/health` | **200** | same payload (earlier probe) |
| `GET /v1/events` | **400** | empty body (route exists; GET is not ingest) |
| `GET /api/events/purchase.completed` | **404** | — |

**NECTAR health: PASS**

Service is available. Database reported `ok`. Environment `production`.

PlayR local `.env.local` still points BFF/core URLs at **localhost**, not this Cloud Run host.

---

## 3. Authentication / signing

### PlayR (this repo)

| Variable | Required by PlayR code? | Present in PlayR `.env.local` |
| -------- | ----------------------- | ----------------------------- |
| `NECTAR_API_URL` | **No** — unused | **absent** |
| `NECTAR_SIGNING_SECRET` | **No** — unused | **absent** |
| `PLATFORM_TOKEN_STREETPLAYR` | **No** — unused | **absent** |
| `NEXT_PUBLIC_NECTAR_API_URL` | Yes (tenant client base) | **absent** (falls back to `https://api.nectar.local`) |
| `NECTAR_CORE_API_URL` | Example/BFF; storefront emit does not use it | **present** (localhost host) |
| `NEXT_PUBLIC_NECTAR_BFF_URL` | BFF | **present** (localhost host) |
| `NECTAR_PLATFORM_TOKEN` | Present locally; **not** the HMAC signing contract | **present** (value not printed) |

PlayR signing: **none**. `NectarTenantClient` sets `x-brand-id` and posts JSON. No HMAC. No `X-Nectar-Signature`. No `X-Nectar-Token`. No `X-Nectar-Platform`.

### Real NECTAR ingest contract (StreetplayR client — not wired in PlayR)

`POST {NECTAR_API_URL}/v1/events`

Headers:

- `X-Nectar-Platform: streetplayr` (hardcoded platform id)
- `X-Nectar-Token: NECTAR_SIGNING_SECRET ?? PLATFORM_TOKEN_STREETPLAYR`
- `X-Nectar-Signature: sha256=` + HMAC-SHA256(body, token)

Envelope: `eventId`, `eventType`, `version`, `timestamp`, `actorUserId`, `platform`, `payload`.

StreetplayR **local** `.env.local` (names/hosts only):

| Variable | Status |
| -------- | ------ |
| `NECTAR_API_URL` | **present** — host `nectar-api-1081952187019.asia-south1.run.app` (new URL) |
| `NEXT_PUBLIC_NECTAR_API_URL` | **present** — host `localhost` (must not be used as production ingest base) |
| `NECTAR_SIGNING_SECRET` | **absent** |
| `PLATFORM_TOKEN_STREETPLAYR` | **present** (fallback signing token; value not printed) |

Production PlayR would need its **own** platform id + secret if NECTAR `platforms` is `streetplayr` only. Do not reuse StreetplayR’s token on PlayR without an explicit NECTAR platform row.

---

## 4. PlayR → NECTAR event path

Traced in this repo:

```
POST /api/orders  (PlayR JSON DB)
  → local XP/points: Math.round(total * 0.1)   [apps/playr/src/app/api/[[...path]]/route.ts]
  → CheckoutProvider.emitPurchaseCompleted()
       → unsigned POST {NEXT_PUBLIC_NECTAR_API_URL}/api/events/purchase.completed
  → (if Razorpay webhook order.paid) second emit from /api/webhooks/payment
```

This is **not**:

```
successful payment
  → purchase.completed
  → HMAC sign
  → POST /v1/events
  → NECTAR ingest
  → RewardEngine
```

That path exists only in StreetplayR: `pending → confirmed` in `lib/orchestration/order.ts` → `emitEvent()` → `POST /v1/events`. `eventId = orders.id`. Failures swallowed (5s timeout, no outbox).

PlayR emit failures are also swallowed. Wrong path, unsigned, default host `api.nectar.local`.

**Phase 3 signed-event result:**

```
SIGNED EVENT PRECHECK NOT AVAILABLE WITHOUT ORDER
```

Reasons:

1. PlayR cannot produce a signed request.
2. StreetplayR has no safe non-purchase ingest ping.
3. Posting `purchase.completed` would be a ledger/reward write. Forbidden this preflight.

Not fabricated as success.

---

## 5. Idempotency

**Not executed.** Depends on Phase 3.

Contract (StreetplayR `PURCHASE_COMPLETED_CONTRACT.md`, not PlayR):

- First ingest of `eventId` → accepted (`status: queued` / equivalent).
- Same body/`eventId` again → `{ status: 'duplicate' }` via NECTAR events PK.
- Uniware side: `idempotencyGuard('unicommerce:order_create:' + order.id)` TTL 24h (StreetplayR only).

PlayR has **no** NECTAR PK idempotency. Checkout + Razorpay webhook can emit twice with **different** payloads (`displayId` vs Razorpay `order_id`).

Ledger double-entry for a signed event: **unproven**.

---

## 6. Vercel production configuration

### PlayR frontend repo

- `apps/playr/vercel.json` is build config only.
- **No** `.vercel/project.json`.
- This machine’s Vercel CLI (`qalalabs` / `aumvedabyarchanajain-ui`) lists **one** project: `aumveda-website-live-admin`. **No PlayR project.**
- `vercel env ls` from the PlayR repo: *codebase isn’t linked*.

**Cannot prove PlayR production `NECTAR_API_URL` is the new host.**

PlayR source would ignore `NECTAR_API_URL` even if set.

This is **not** proven as “still the old URL”. It is:

**BLOCKED — PLAYR VERCEL NECTAR URL UNVERIFIED (project not on this CLI; PlayR does not read `NECTAR_API_URL`)**

Signing-secret variable on PlayR Vercel: **not inspectable**. PlayR does not use `NECTAR_SIGNING_SECRET`.

### StreetplayR (actual HMAC + Easebuzz + Unicommerce deploy)

- Linked locally as `streetplayr-live` / org `team_OqwhNvKva7ffSI5jPgKUkeKY`.
- This CLI **cannot load** that project’s settings (wrong Vercel team). Env values unread. **No Vercel writes attempted.**

Public production check (read-only):

`GET https://www.streetplayr.com/api/health`

```json
{"status":"degraded","environment":"production",
 "subsystems":{"env":"degraded","supabase":"ok","auth":"ok","cron":"ok",
               "webhooks":"degraded","realtime":"ok","unicommerce":"degraded"}}
```

Public payload **omits** NECTAR (detailed nectar probe is behind `CRON_SECRET`; secret not sent).

StreetplayR **local** `NECTAR_API_URL` already uses the new Cloud Run host. That does **not** prove Vercel production does.

`playr.in` is **Shopify** (Cloudflare + `_shopify_*` cookies), not this Next.js PlayR app.

---

## 7. Reward ownership

| Concern | PlayR (this repo) | StreetplayR (elsewhere) |
| ------- | ----------------- | ----------------------- |
| Purchase rewards | **Local.** `POST /api/orders` adds `Math.round(total * 0.1)` to `rewardsPoints` and `xp`. | Tests/docs: **no** local purchase SPRR/XP. NECTAR owns `purchase.completed`. |
| NECTAR as purchase-reward authority | **No** | **Yes** (if emit succeeds) |
| `redeemSPRR` | **Does not exist** | Local by design (`lib/nectar/engine.ts`, checkout credits) |
| Refunds | Local wallet/points deduct on order path only; no Uniware/Easebuzz refund engine | `refundSPRR` local by design |
| Emit exactly once | **No.** Order save + Razorpay `order.paid` webhook are two emitters. No shared event id. | Intended once per `pending → confirmed`, `eventId = orders.id`. Fire-and-forget; retry can duplicate at NECTAR (PK returns duplicate) but a lost emit is never retried. |

**PlayR independently awards purchase rewards.** NECTAR is not the purchase-reward authority for this storefront.

---

## 8. Unicommerce readiness

**Zero Unicommerce code in the PlayR repo.** Grep: no `unicommerce`, no `TEST-E2E-001`.

Integration lives in StreetplayR:

`C:\Users\pc\Desktop\streetplayr - open code\src\integrations\unicommerce\`

Also: Desktop MCP `unicommerce-mcp-master` (not used this preflight).

| Requirement | Status |
| -------------------- | ------ |
| Reachability | **PASS (host).** `https://playr.unicommerce.com` — CloudFront/Uniware. `GET /oauth/token` → **401** (endpoint live). `GET /services/soap/?version=1.9` → **405**. **No order created.** |
| Authentication | **Configured in StreetplayR local env only** (`UNICOMMERCE_USERNAME` / `UNICOMMERCE_PASSWORD` present; values not printed). Live token **not** obtained this preflight. Production `www.streetplayr.com` health: **unicommerce=degraded**. |
| Channel | StreetplayR code: `UNICOMMERCE_CHANNEL_CODE` or default **`STREETPLAYR_WEB`**. Local env: channel var **absent** → default. |
| Facility | Local env: **`playR_Delhi`**. Tests use the same string. Production facility not confirmed via SOAP. |
| SKU mapping | StreetplayR maps `product_variants.sku` → Uniware `saleOrderItems.sku`. PlayR Bluorng uses **handles**, not warehouse SKUs. **No PlayR mapping.** Probe SKU in StreetplayR health: `PS-TEE-CRT-WHT` (or `UNICOMMERCE_PROBE_SKU`). **`TEST-E2E-001` not in PlayR.** |
| Order creation path | StreetplayR `UnicommerceOrderService.createOrder` (SOAP Channel + REST mapper). Triggered from payment orchestration after confirm — **not** from PlayR checkout. |
| Duplicate protection | StreetplayR `idempotencyGuard('unicommerce:order_create:' + order.id)`. PlayR: **none**. |

PlayR is **not** technically ready to place `TEST-E2E-001` into Uniware.

StreetplayR **code** is ready-shaped; **production health is degraded**. Local credentials exist; production Vercel Unicommerce config unverified.

---

## 9. Test product readiness

**`TEST-E2E-001` at ₹5 was not created.**

| Question | Finding |
| -------- | ------- |
| 1. Authoritative product source | **Split.** PlayR UI bible: `apps/playr/src/lib/bluorng-data.ts`. PlayR JSON DB: `packages/nectar-core/src/db/db.ts`. Live `playr.in`: Shopify. Warehouse: **Unicommerce** (StreetplayR). StreetplayR sellable SKUs: Supabase `product_variants.sku`. |
| 2. Product creation mechanism | Uniware item type + StreetplayR product sync (`UnicommerceProductService` / cron). **Not** a PlayR JSON-DB edit. |
| 3. SKU source of truth (warehouse) | Unicommerce SKU code. |
| 4. NECTAR product mapping | NECTAR purchase payload is order totals / `isFirstOrder` / platform — **not** a PlayR SKU map. No PlayR NECTAR product table. |
| 5. Unicommerce SKU mapping | StreetplayR `item.sku` must **equal** Uniware SKU. |
| 6. Inventory source | Unicommerce (StreetplayR sync). PlayR Shopify adapter inventory is fake (`available ? 10 : 0`). |

### Safe create path (do not run until authorized)

1. Create Uniware item **`TEST-E2E-001`**, facility `playR_Delhi`, selling price ₹5, inventory > 0, channel `STREETPLAYR_WEB` (or the live channel code).
2. Let StreetplayR product/inventory sync pull it into `product_variants` (or use the existing admin/sync path). **Do not** hand-edit production Postgres.
3. Confirm `product_variants.sku = TEST-E2E-001`, `price = 5`, `currency = INR`, `is_active = true`.
4. If the ₹5 E2E is meant to run on **PlayR Next.js**, that is a **separate** catalog + HMAC + Uniware job. Do not paste the SKU into `bluorng-data.ts` and call it warehouse-ready.
5. If the ₹5 E2E is meant to run on **StreetplayR / streetplayr.com**, skip PlayR catalog.

StreetplayR already has a probe query for `sku = TEST-E2E-001` (`scripts/e2e-inventory-probe.ts`). **Not run** this preflight (would use service-role against live Supabase).

---

## 10. Easebuzz readiness

**PlayR production payment gateway is not Easebuzz.**

PlayR checkout types: `credit_card | upi | cod | razorpay | ccavenue`. Gate: `apps/playr/src/lib/payment-mode.ts`. Live Razorpay is **explicitly disabled** (`createRazorpayOrderAction` throws if live path is reached). Local PlayR: no `EASEBUZZ_*`, no `NEXT_PUBLIC_PAYMENT_MODE`.

Easebuzz is **StreetplayR**:

| Item | Value |
| ---- | ----- |
| Vars | `EASEBUZZ_MERCHANT_KEY`, `EASEBUZZ_SALT`, `EASEBUZZ_ENV` |
| StreetplayR local `EASEBUZZ_ENV` | **`prod`** |
| Pay host if prod | `https://pay.easebuzz.in` |
| Callback / webhook | `{NEXT_PUBLIC_SITE_URL}/api/webhooks/easebuzz` |
| Local site URL | `https://www.streetplayr.com` |
| Production public health | **webhooks=degraded** (Easebuzz key/salt/env treated as not fully configured on the deployed app) |

A real **₹5 charge would occur** if someone initiated Easebuzz with `EASEBUZZ_ENV=prod` and live merchant keys. **Not initiated.**

PlayR mock/COD path does **not** hit Easebuzz.

**Verdict:** `NOT READY` for authorized ₹5 Easebuzz E2E from PlayR.

StreetplayR production also **NOT READY** until Vercel Easebuzz + public `webhooks` health is `ok`. Local StreetplayR `EASEBUZZ_ENV=prod` is an accidental-charge risk if checkout is run against that env.

---

## 11. GO / NO-GO

## NO-GO

Blockers:

1. **NEW NECTAR URL is healthy** — this item alone PASSES. Everything below fails GO.
2. PlayR has **no HMAC signing client**, no `NECTAR_API_URL`, no `NECTAR_SIGNING_SECRET` / `PLATFORM_TOKEN_STREETPLAYR`.
3. PlayR emit path is **unsigned** `POST /api/events/purchase.completed`, not `POST /v1/events`.
4. Platform id on the working client is **`streetplayr`**, not `playr`.
5. `SIGNED EVENT PRECHECK NOT AVAILABLE WITHOUT ORDER` — signed ingest unproven.
6. Idempotency (accepted → duplicate) **not run**.
7. **BLOCKED — PLAYR VERCEL NECTAR URL UNVERIFIED.** PlayR Vercel project not on this CLI. PlayR would not use `NECTAR_API_URL` anyway.
8. StreetplayR Vercel env unread (wrong team). Cannot confirm production uses the new Cloud Run host.
9. `https://www.streetplayr.com/api/health` is **degraded** (`env`, `webhooks`, `unicommerce`).
10. PlayR **locally awards** purchase XP/points. NECTAR is not purchase-reward authority here. Dual emit (order + Razorpay webhook).
11. **No Unicommerce integration in PlayR.** StreetplayR Uniware production health degraded. `TEST-E2E-001` mapping not in PlayR.
12. Easebuzz **not** PlayR’s gateway. PlayR live Razorpay disabled. StreetplayR production webhooks degraded. **NOT READY** for authorized ₹5 charge.
13. `TEST-E2E-001` ₹5 product **not created** (correct for this phase) and not mapped in PlayR catalog.

Local PlayR storefront E2E (explore → cart → mock/COD order → account) remains previously verified. **Do not treat that as production NECTAR/Uniware/Easebuzz readiness.**

---

## 12. Exact next action

**Do not place a ₹5 live order.**

Authorized humans only, in this order:

1. Confirm **which storefront** is the ₹5 E2E surface: PlayR Next.js (this repo) vs StreetplayR (`streetplayr.com`). They are not the same stack.
2. On the Vercel project that actually serves that surface, set `NECTAR_API_URL=https://nectar-api-1081952187019.asia-south1.run.app` and the matching signing var (`NECTAR_SIGNING_SECRET` or `PLATFORM_TOKEN_STREETPLAYR`). Redeploy. **This CLI must not do it until explicitly authorized.**
3. If the surface is PlayR: **code change required** (out of scope here) — HMAC client, `/v1/events`, remove local purchase XP grant, single emit, Uniware bridge. Do not ship ₹5 before that.
4. If the surface is StreetplayR: fix production health (`env` / Easebuzz webhooks / Unicommerce) until `GET https://www.streetplayr.com/api/health` is not `degraded`. Then create `TEST-E2E-001` in Uniware + sync — not via PlayR DB edits.
5. Only after 2–4: authorized ₹5 Easebuzz test on the chosen surface.

No payment submitted. No order created. No Vercel mutation. No commit.
)
