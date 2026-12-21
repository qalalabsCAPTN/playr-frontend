# PlayR Environment Configuration

Canonical identity: `platform = playr`, `brandId = playr`, `NEXT_PUBLIC_BRAND_ID=playr`.

Do **not** use `playr-game`, `playr-club`, or `streetplayr` for PlayR.

Secrets stay server-side. Prefer GCP Secret Manager names with `playr-` prefix (see `deploy/README.md`). Template: `.env.example`.

## Configuration matrix

| Variable | Purpose | Required | Scope | Secret Manager | Feature | Validation |
|----------|---------|----------|-------|----------------|---------|------------|
| `NEXT_PUBLIC_BRAND_ID` | Brand id | Yes (`playr`) | Public | — | Catalog, orders, NECTAR | `/api/health` |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL | Yes (prod) | Public | — | Auth redirects, emails, SEO | https, not localhost in prod |
| `AUTH_SECRET` | NextAuth JWT | Yes | Server | `playr-auth-secret` | Auth | presence |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase URL | Yes | Public | — | DB/Auth | presence |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key | Yes | Public | — | Client auth | presence |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role | Yes | Server | `playr-supabase-service-role` | Checkout, webhooks | presence |
| `DATABASE_URL` | Postgres (migrations) | For apply scripts | Server | optional | Migrations | script exit 2 if missing |
| `EASEBUZZ_MERCHANT_KEY` | Merchant key | Yes (payments) | Server | `playr-easebuzz-key` | Checkout | presence |
| `EASEBUZZ_SALT` | Hash salt | Yes (payments) | Server | `playr-easebuzz-salt` | Checkout/webhooks | hash verify |
| `EASEBUZZ_ENV` | `test`\|`prod` | Yes | Server | — | Gateway host | enum |
| `CRON_SECRET` | Cron bearer | Yes (schedulers) | Server | `playr-cron-secret` | Cron jobs | 401 without |
| `NECTAR_CORE_API_URL` | Core API base (preferred) | For loyalty | Server | — | Outbox / identity | POST `/api/events` → 202 JSON |
| `NECTAR_API_URL` | Legacy API base | Fallback if CORE unset | Server | — | Outbox flush | same contract |
| `NECTAR_SIGNING_SECRET` | HMAC secret | For loyalty | Server | `playr-nectar-signing` | Outbox | HMAC tests |
| `UNICOMMERCE_*` | Uniware API (SOAP) | Optional (site works without) | Server | `playr-uniware-*` | Sync/fulfillment | `isUnicommerceLiveConfigured` |
| `UNICOMMERCE_CHANNEL_*` | Channel connector | For inventory push | Server | `playr-uniware-channel*` | `/authToken`, `/updateInventory` (+ `/api/channel/*`) | dedicated user/pass/HMAC |
| `UNICOMMERCE_WEBHOOK_SECRET` | Status webhook HMAC | For ship/deliver events | Server | `playr-uniware-webhook` | `/api/webhooks/unicommerce` | presence |
| `DEMO_INVENTORY_MODE` | Demo guard | Prod: `false` | Server | — | Uniware | health INVALID if true |
| `SMTP_*` / `TRANSACTIONAL_FROM_EMAIL` | Mail | For transactional email | Server | `playr-smtp-password` | Order emails | presence |
| `SENTRY_DSN` | Error monitoring | Optional | Server | `playr-sentry-dsn` | Observability | presence |
| `ADMIN_EMAILS` | Admin allowlist | For admin bootstrap | Server | — | Admin RBAC | `/api/admin/me` |
| `GOOGLE_CLIENT_*` / `FACEBOOK_CLIENT_*` | OAuth | Optional | Server | — | Social login | providers gated |
| `SHIPPING_*` / `GST_*` | Commerce rules | Optional (defaults) | Server | — | Totals | unit tests |

## Preflight

1. Copy `.env.example` → `.env.local` (local only).
2. `pnpm --filter playr dev` — instrumentation runs `validateEnvironment`.
3. `GET /api/health` — `productionReady` is true only when launch-critical vars are set (never forced).
4. Apply migrations `00003` + `00004` with `DATABASE_URL` (see `scripts/apply-*-migration.cjs`).

## Dev vs production

| Concern | Development | Production |
|---------|-------------|------------|
| `EASEBUZZ_ENV` | `test` | `prod` |
| `DEMO_INVENTORY_MODE` | may be `true` | must be `false` |
| `NEXT_PUBLIC_SITE_URL` | localhost OK | https production host |
| OTP | in-memory + `devCode` | requires SMS provider env |
| Razorpay | disabled (410) | disabled |

## Not part of current storefront UI

Google AI try-on and Google Sheets notify-me are **not implemented** in this app. Optional env keys are documented in `.env.example` only for future use — do not treat as launch blockers.
