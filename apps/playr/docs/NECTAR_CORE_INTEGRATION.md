# PlayR → NECTAR Core API

PlayR is a **platform emitter**. NECTAR owns universal identity, wallet, and rewards.

## Base URL

| Env | Role |
|---|---|
| `NECTAR_CORE_API_URL` | **Preferred** Core API base (JSON Cloud Run) |
| `NECTAR_API_URL` | Legacy fallback if CORE unset (set to same Core URL) |
| `NECTAR_SIGNING_SECRET` (or `NECTAR_PLATFORM_TOKEN` / `PLATFORM_TOKEN_PLAYR`) | HMAC + `X-Nectar-Token` |

Production Core: `https://nectar-core-api-ryxz4ibsba-el.a.run.app`

Do **not** point either URL at the HTML Next marketing/`nectar-api` service. Health must return JSON from `GET /api/health`.

Platform header is always `X-Nectar-Platform: playr`.

**Never** expose the platform token to the browser (`NEXT_PUBLIC_*` forbidden for secrets).

## Contracts used

| Method | Path | PlayR usage |
|---|---|---|
| POST | `/api/events` (rewrite `/v1/events`) | `purchase.completed` after Easebuzz success |
| POST | `/api/identity` (rewrite `/v1/identity`) | `action=register` with email + `externalId` = PlayR user UUID |
| GET | `/api/identity?platform=playr&externalId=` | Resolve NECTAR universal id before emit |
| GET | `/api/wallet?userId=` | Server BFF → account wallet / XP / tier |

## Purchase payload (amount_paise)

Core grantor prefers paise:

```
SPRR = floor(amount_paise / 100)
XP   = floor(amount_paise / 50)
```

PlayR `orders.grand_total` is **rupees**. Emit converts:

```json
{
  "orderId": "<uuid>",
  "orderTotal": 1499,
  "amount_paise": 149900,
  "amountPaise": 149900,
  "currency": "INR",
  "isFirstOrder": false,
  "siteId": "playr",
  "playrUserId": "<playr-uuid>"
}
```

## Payment → purchase event (async, non-blocking)

1. Easebuzz webhook marks order paid.
2. `enqueueNectarPurchase` upserts `nectar_outbox` (or order-notes fallback).
3. `scheduleNectarOutboxFlush` fires delivery **without awaiting** on the redirect path.
4. Cron `flush-nectar-outbox` / `reconciliation` retries pending rows.

Checkout **never fails** if NECTAR is down. Outbox + cron are the durability path.

`actorUserId` prefers the NECTAR universal id (via identity register/resolve). Payload also keeps `playrUserId`.

## Identity linking

On register (`ensurePlayrCustomer`) and login (`authenticatePlayrEmailPassword`), PlayR links only if Core has no `playr` external id yet:

```json
POST /api/identity
{
  "action": "register",
  "platform": "playr",
  "externalId": "<playr-profile-uuid>",
  "email": "customer@example.com",
  "displayName": "…"
}
```

NECTAR owns the returned universal `userId`. PlayR must not invent a second loyalty id.

## Storefront BFF (no token in browser)

| Browser path | Server → Core |
|---|---|
| `GET /api/nectar/wallet` | `GET /api/wallet?userId=<nectarId>` |
| `GET /api/nectar/xp` | same wallets → `xp` type |
| `GET /api/nectar/tier` | tier from XP thresholds |
| `GET /api/loyalty/users/{id}/wallet\|xp\|rewards` | same Core read (session/self) |

## Code map

| File | Role |
|---|---|
| `src/lib/nectar/config.ts` | CORE URL preference + auth headers |
| `src/lib/nectar/purchase-event.ts` | HMAC POST events + `toAmountPaise` |
| `src/lib/nectar/identity.ts` | Register / resolve |
| `src/lib/nectar/loyalty-read.ts` | Core wallet/XP/tier server read |
| `src/lib/db/orders.ts` | Outbox enqueue + flush |
| `src/app/api/webhooks/easebuzz/route.ts` | Enqueue + async flush on paid |
| `src/app/api/cron/[job]/route.ts` | `flush-nectar-outbox` |
| `src/app/api/nectar/{wallet,xp,tier}/route.ts` | Session BFF |

## Deploy env checklist

Set on Cloud Run (merge, never wipe):

| Var | Notes |
|---|---|
| `NECTAR_CORE_API_URL` | `https://nectar-core-api-ryxz4ibsba-el.a.run.app` |
| `NECTAR_API_URL` | Same Core URL (fallback) |
| `NECTAR_SIGNING_SECRET` | Matches Core `platforms.signing_secret` for `playr` |

`apps/playr/cloudbuild.yaml` updates Core URL via `--update-env-vars`; signing secret must already be on the service.
