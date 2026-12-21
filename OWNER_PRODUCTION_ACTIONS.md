# OWNER ACTION REQUIRED — PlayR activation (post blocker-closure)

Verified **2026-10-15**. StreetPlayR Cloud Run revision unchanged (`streetplayr-cronfix`).  
Verdict remains: **CONDITIONALLY PRODUCTION READY**.

Do **not** paste production secrets into chat or git. Use Secret Manager / Cloud Run env / local `.env.local`.

Evidence: `PLAYR_PREFLIGHT_EVIDENCE.json`, `PLAYR_PRODUCTION_FINAL_REPORT.md`, `apps/playr/deploy/README.md`.

---

## CRITICAL FINDING (fix before next deploy)

Live Cloud Run service `playr` currently binds **StreetPlayR** secrets:

- `streetplayr-easebuzz-key` / `streetplayr-easebuzz-salt`
- `streetplayr-uniware-password`
- `UNICOMMERCE_USERNAME=streetplayr`

That breaks merchant/channel isolation. Create dedicated `playr-*` secrets and redeploy **this repo** onto service `playr`. Until then, agent will **not** redeploy a revision that keeps those bindings.

---

## A. REQUIRED BEFORE FIRST SAFE PRODUCTION DEPLOYMENT

| Name | Purpose | Obtain | Configure | Secret? | Now |
|------|---------|--------|-----------|---------|-----|
| `DATABASE_URL` (or SQL Editor) | Apply `00003`+`00004` | Supabase → Database → URI | Run apply scripts **or** SQL Editor on `sayxtpglwjiinnrftifq` | Yes | **MISSING** |
| Apply `00003_playr_inventory_rpc_compat.sql` | `nectar_outbox` + inventory RPC compat | Repo file | Supabase SQL | — | **NOT APPLIED** (PGRST205) |
| Apply `00004_playr_integration_events.sql` | `integration_events` + `playr_payment_events` | Repo file | Supabase SQL | — | **NOT APPLIED** (PGRST205) |
| Create Secret Manager `playr-auth-secret` | NextAuth | generate | bind → `AUTH_SECRET` on service `playr` | Yes | Missing (only streetplayr-*) |
| Create `playr-cron-secret` | Cron bearer | generate | `CRON_SECRET` | Yes | Missing |
| Create `playr-supabase-service-role` *(or confirm shared OK)* | Service role | Supabase | `SUPABASE_SERVICE_ROLE_KEY` | Yes | Live uses `streetplayr-supabase-service-role` |
| `NEXT_PUBLIC_SITE_URL` for Cloud Run | Canonical until DNS cutover | Use `https://playr-ryxz4ibsba-el.a.run.app` | Cloud Run env | No | Live has `https://playr.in` while DNS still Shopify |
| Authorize deploy of **this** monorepo onto service `playr` | Ship webhook/admin/health code | Owner OK | `gcloud builds submit --config=apps/playr/cloudbuild.yaml` | — | Not authorized / secrets incomplete |
| `DEMO_INVENTORY_MODE=false` | Prod guard | fixed | Cloud Run env | No | Already false on live |

---

## B. REQUIRED TO ACTIVATE PAYMENTS

| Name | Configure | Now |
|------|-----------|-----|
| `EASEBUZZ_MERCHANT_KEY` | Secret `playr-easebuzz-key` → Cloud Run + local | **MISSING** (do **not** reuse `streetplayr-easebuzz-key`) |
| `EASEBUZZ_SALT` | Secret `playr-easebuzz-salt` | **MISSING** |
| `EASEBUZZ_ENV=prod` | Cloud Run env | Live already `prod` |
| Easebuzz webhook/callback URL | Merchant dashboard → `https://<PLAYR_HOST>/api/webhooks/easebuzz` | Pending PlayR host + keys |
| Explicit OK for sandbox/live charge test | Chat authorization | Not given — agent will not charge |

---

## C. REQUIRED TO ACTIVATE UNICOMMERCE (connection pack)

Shared tenant OK: `https://playr.unicommerce.com` + facility `playR_Delhi` + SOAP.  
**Isolate from StreetPlayR:** channel code, API user, channel password, webhook secret, cron secret, brand=`playR` (not `playR STREET`).

| Name | Now |
|------|-----|
| Dedicated playR API user (not `streetplayr`) | Live still `streetplayr` — owner Uniware admin |
| Dedicated playR channel (prefer not `CUSTOM`) | Live `PLAYR_CUSTOM` — confirm or recreate |
| SKU Brand = `playR` (not `playR STREET`) | Owner confirm in Uniware |
| `UNICOMMERCE_API_URL` | Live `https://playr.unicommerce.com` OK |
| `UNICOMMERCE_USERNAME` / `PASSWORD` | Dedicated → secret `playr-uniware-password` |
| `UNICOMMERCE_FACILITY_CODE` | Live `playR_Delhi` OK (shared facility fine) |
| `UNICOMMERCE_CHANNEL_CODE` | Live `PLAYR_CUSTOM` — verify playR-only |
| `UNICOMMERCE_TRANSPORT_MODE=SOAP` | Set on deploy |
| `UNICOMMERCE_WEBHOOK_SECRET` | Dedicated `playr-uniware-webhook` — **not** StreetPlayR |
| `UNICOMMERCE_CHANNEL_USERNAME` / `PASSWORD` / `SECRET` | Missing on live Cloud Run — required for push |
| `CRON_SECRET` | Live still binds `streetplayr-cron-secret` — create `playr-cron-secret` + **rotate** (leaked in agent logs) |
| Brand gate | Code: contains `playR`, excludes `playR STREET` |
| Channel callbacks in Uniware | `https://<PLAYR_HOST>/authToken` + `/updateInventory` (+ optional `/api/webhooks/unicommerce`) |
| Redeploy this repo | **Done** — revision `playr-00024-bmn`; new `/api/health` + channel routes live |
| Cloud Run `--timeout=900` | **Done** |
| Cloud Scheduler densify + `playr-cron-secret` | **Done** |
| Uniware channel connector paste | **YOU** — user `playr-channel`, password from `playr-uniware-channel-password`, callbacks to Cloud Run `/authToken` + `/updateInventory` (see `apps/playr/deploy/CHANNEL_CONNECTOR.txt`) |

Website can sell without Uni; fulfillment waits.

---

## D. REQUIRED TO ACTIVATE NECTAR

| Name | Now |
|------|-----|
| Real Events API base where `POST /v1/events` → **202 JSON** | **NOT FOUND** in GCP. `nectar-api` Cloud Run is a Next HTML app (`/api/health` works; `/v1/events` = 404 HTML titled StreetplayR) |
| `NECTAR_API_URL` | Set only after 202 JSON proven |
| Signing secret | Prefer `playr-nectar-signing` → `NECTAR_SIGNING_SECRET` (code also accepts `PLATFORM_TOKEN_PLAYR`) |
| Platform allowlist `playr` on Events service | Owner/NECTAR ops |
| Outbox table | Comes from migration `00003`/`00004` |

**Rejected hosts (probed):**

- `https://nectar-api-ryxz4ibsba-el.a.run.app/v1/events` → 404 HTML  
- `https://nectar-api-1081952187019.asia-south1.run.app/v1/events` → 404 HTML  

Deploy/find the real Events API service (not the HTML Next app currently named `nectar-api`).

---

## E. REQUIRED FOR AUTH AND OAUTH

| Item | Now |
|------|-----|
| Email/password | Code ready |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | **MISSING** |
| `FACEBOOK_CLIENT_ID` / `FACEBOOK_CLIENT_SECRET` | **MISSING** |
| Supabase redirect allowlist | Add `https://playr-ryxz4ibsba-el.a.run.app/auth/callback` and/or final domain; remove localhost in prod |
| `ADMIN_EMAILS` or `profiles.role=admin` | Needed for `/admin` after RBAC gate |
| SMS for OTP (`SMS_PROVIDER_API_KEY` or `TWILIO_AUTH_TOKEN`) | Optional; OTP disabled in prod without it |

---

## F. REQUIRED FOR EMAIL

| Name | Now |
|------|-----|
| `SMTP_HOST` / `PORT` / `USER` / `PASSWORD` | Local SET; create `playr-smtp-password` for Cloud Run |
| `TRANSACTIONAL_FROM_EMAIL` | Live uses `playR <orders@playR.in>` — confirm SPF/DKIM |
| Delivery proof | After first paid order |

---

## G. AI TRY-ON / GOOGLE SHEETS

**NOT APPLICABLE** to current storefront UI. Not launch blockers.  
(Live Cloud Run still binds `streetplayr-google-ai-key` — unused by this repo’s routes.)

---

## H. REQUIRED FOR MONITORING

| Name | Now |
|------|-----|
| `SENTRY_DSN` → secret `playr-sentry-dsn` | **MISSING** |
| GTM / analytics | Confirm no StreetPlayR / dev IDs on PlayR surface |

---

## I. REQUIRED FOR DOMAIN AND GCP

| Action | Now |
|--------|-----|
| Keep `playr.in` on Shopify until cutover OK | DNS `23.227.38.65` — **do not change** without explicit approval |
| Soft-launch host | `https://playr-ryxz4ibsba-el.a.run.app` already exists |
| Create `playr-*` secrets | None exist today |
| Redeploy this repo to service `playr` | After secrets + migrations |
| Create PlayR Cloud Scheduler jobs | None today (only StreetPlayR → streetplayr.com) |
| IAM | `tech@playr.in` can describe/deploy in `streetplayr-production` |

---

## J. OPTIONAL / NON-BLOCKING

- UniCommerce go-live (site works without)
- OAuth
- Sentry
- Phone OTP
- Wallet sync cron
- Coupon SoR off JSON `db_store.json`

---

## Exact sequence after you supply the pack

1. Apply SQL `00003` + `00004` → prove REST tables exist.  
2. Create `playr-*` Secret Manager secrets (Easebuzz, cron, nectar signing, SMTP, …).  
3. Authorize: “deploy this repo to Cloud Run `playr` with playr-* secrets only”.  
4. Agent redeploys, verifies `/api/health` (`productionReady` only if gate true).  
5. Point Easebuzz callbacks at PlayR host.  
6. Authorize one **sandbox** payment test (or explicit live charge).  
7. Agent runs paid chain + webhook replay; only then **PRODUCTION READY**.
