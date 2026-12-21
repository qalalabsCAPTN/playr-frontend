# PLAYR Production Final Report

**Date:** 2026-10-15 (blocker-closure pass)  
**Platform / brand:** `playr`  
**UI:** preserved (no redesign)  
**Verdict:** **CONDITIONALLY PRODUCTION READY**  
`productionReady` **not** forced. Live paid chain **not** run.

Evidence dump: `PLAYR_PREFLIGHT_EVIDENCE.json` (from `node apps/playr/scripts/preflight-production.cjs`).

---

## 1. Completed this pass (with evidence)

| Task | Result | Evidence |
|------|--------|----------|
| Read prior reports / deploy README | Done | Used as SoT |
| Schema probe via Supabase REST | Done | `nectar_outbox` / `integration_events` / `playr_payment_events` → **PGRST205**; `inventory`/`orders`/`profiles`/`payment_events`/`inventory_reservations` → **206** |
| RPC probe | Done | `release_expired_reservations` → **200** `0`; inventory RPCs exist (PGRST202 on `{}`) |
| Migration apply | **BLOCKED** | `DATABASE_URL` / `SUPABASE_DB_URL` **MISSING** — SQL files ready (`00003`, `00004`) |
| GCP inventory | Done | Project `streetplayr-production`; services `playr`, `streetplayr`, `nectar-api`, `tally-mcp-server` |
| StreetPlayR safety | PASS | `streetplayr` still `streetplayr-cronfix` — **not modified** |
| Cloud Run deploy of this repo | **NOT EXECUTED** | Gate: no `playr-*` secrets; live `playr` binds `streetplayr-easebuzz-*` (forbidden to perpetuate) |
| Easebuzz live test | **BLOCKED** | Local PlayR key/salt missing; will not use StreetPlayR merchant secrets |
| Unicommerce live test | **BLOCKED** | Local `UNICOMMERCE_*` missing; live service uses `username=streetplayr` (isolation fail) |
| NECTAR `/v1/events` | **BLOCKED** | `nectar-api-*.run.app` POST `/v1/events` → **404 HTML** (StreetPlayR Next app). Not Events API |
| Auth / SMTP / Sentry live proof | PARTIAL | SMTP host SET locally; OAuth/Sentry missing; no live provider acceptance proof |
| Code hardening | Done | `PLATFORM_TOKEN_PLAYR` alias; Stripe-shaped `payment_events` fallback; deploy docs corrected to service `playr` |
| Tests / typecheck | PASS | **53 passed** / 0 failed; `tsc --noEmit` clean |
| DNS | Noted | `playr.in` → `23.227.38.65` (Shopify). No cutover |

---

## 2. Deployment status

| Item | Status |
|------|--------|
| GCP project | `streetplayr-production` (shared; PlayR service isolated by name) |
| Cloud Run service | **`playr`** (not `playr-storefront`) |
| URL | `https://playr-ryxz4ibsba-el.a.run.app` |
| Ready revision | `playr-00016-z2c` (older image `…/playr:afe5b5d`) |
| This-repo revision deployed? | **NO** |
| Health on live URL | Old shape: `{"status":"healthy","brand":"playr",…}` — claims Easebuzz/Uni/NECTAR “connected” using **StreetPlayR** secret bindings |
| Secret Manager | Only `streetplayr-*` secrets exist — **zero** `playr-*` |
| Scheduler | StreetPlayR jobs only → `www.streetplayr.com` — **no PlayR jobs** |
| `playr.in` | Still Shopify — cutover not authorized |

**Deploy decision:** Held. Redeploying without dedicated PlayR Easebuzz secrets would either (a) keep illegal shared merchant keys, or (b) strip payments. Owner must create `playr-*` secrets first, then authorize deploy of this repo onto service `playr`.

---

## 3. Migration status

| Migration | File | Applied on live Supabase `sayxtpglwjiinnrftifq`? |
|-----------|------|--------------------------------------------------|
| 00003 inventory RPC + outbox | `apps/playr/supabase/migrations/00003_playr_inventory_rpc_compat.sql` | **NO** — `nectar_outbox` PGRST205 |
| 00004 integration_events + playr_payment_events | `apps/playr/supabase/migrations/00004_playr_integration_events.sql` | **NO** — both tables PGRST205 |

**Compatibility note (safe to apply):** Both migrations are additive (`CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, RLS policies). They do **not** drop production tables. Live `payment_events` is Stripe-shaped; `00003`/`00004` do not alter it — `playr_payment_events` is the new Easebuzz table. Webhook code now falls back to `stripe_event_id = easebuzz:<txnid>` on the legacy table until `00004` lands.

**How to apply:** Supabase SQL Editor (project `sayxtpglwjiinnrftifq`) paste both files, **or** set `DATABASE_URL` and run:

```bash
node apps/playr/scripts/apply-00003-migration.cjs
node apps/playr/scripts/apply-00004-migration.cjs
```

Prove: REST `nectar_outbox?limit=1`, `integration_events?limit=1`, `playr_payment_events?limit=1` are **not** PGRST205.

---

## 4. Verified integrations

| Integration | Code | Live verified? | Notes |
|-------------|------|----------------|-------|
| Easebuzz | READY | **NO** | PlayR keys missing locally; Cloud Run uses StreetPlayR keys (must replace) |
| Unicommerce | READY (adapter+webhook+channel) | **NO** | Creds missing; live username `streetplayr` is wrong for PlayR isolation |
| NECTAR Events | READY (HMAC + outbox path) | **NO** | No Events API returning 202 JSON; outbox table missing |
| Supabase | READY | PARTIAL | Catalog/orders/inventory readable; migration tables absent |
| SMTP | READY | **NO** send proof | Host/user SET locally; Cloud Run uses `orders@playR.in` |
| Sentry | Wired | **NO** | DSN missing |
| OAuth Google/Facebook | Wired | **NO** | Client IDs missing |
| Phone OTP | Gated | **NO** | Needs SMS provider in prod |

---

## 5. Tests and build

| Gate | Result |
|------|--------|
| Unit/integration tests | **53 passed**, 0 failed (13 files) |
| Typecheck | PASS |
| Lint | PASS (existing `<img>` warnings only) |
| Production build | PASS (prior pass; not re-run this closure hour) |
| Container push / new revision | NOT DONE |

---

## 6. Full E2E + webhook replay

| Step | Status |
|------|--------|
| Product → Cart → Checkout | Code PASS; not re-browsered this pass |
| Easebuzz charge | **BLOCKED** — no PlayR merchant; no authorization for real charge |
| Verified webhook → paid | **BLOCKED** |
| Inventory convert | **BLOCKED** |
| Unicommerce forward | **BLOCKED** |
| NECTAR `purchase.completed` | **BLOCKED** |
| Email | **BLOCKED** |
| Webhook replay idempotency | **BLOCKED** |

---

## 7. Status matrix

| Area | Status |
|------|--------|
| UI preserved | PASS |
| Tests / typecheck | PASS |
| Checkout math | PASS |
| RLS | PASS |
| Migrations applied | **BLOCKED** |
| Cloud Run this-repo deploy | **BLOCKED** (secret isolation gate) |
| Easebuzz PlayR merchant | **BLOCKED** |
| Unicommerce PlayR channel | **BLOCKED** |
| NECTAR Events API | **BLOCKED** |
| Live E2E | **BLOCKED** |
| Domain cutover | **BLOCKED** (Shopify; needs owner OK) |
| StreetPlayR untouched | PASS |

---

# CONDITIONALLY PRODUCTION READY

Owner/infra blockers remain. See `OWNER_PRODUCTION_ACTIONS.md`.
