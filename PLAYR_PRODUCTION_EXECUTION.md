# PLAYR Production Execution Plan

**Started:** 2026-09-06  
**Updated:** 2026-09-06 (execution session)  
**Target:** PRODUCTION READY  
**Repo:** `playr-frontend` (PlayR brand/UI preserved)

## Current architecture (verified)

| Layer | State |
| ----- | ----- |
| UI | Bluorng/PlayR storefront (Next 15 App Router) |
| Auth | NextAuth credentials → Supabase Auth/profile bridge; Google/Facebook when env set; phone OTP scaffold; `/auth/callback` |
| Catalog | Supabase `brand_id=playr` seeded from Shopify (`100` active products) |
| Cart/Wishlist | localStorage UX + authenticated sync to Supabase `/api/cart` + `/api/wishlist` |
| Checkout | Server quote/create; resolves prices from DB; reservations; Easebuzz initiate |
| Persistence | Shared Supabase/Postgres (StreetPlayR multi-tenant) — **not** JSON for new orders |
| Webhook | `/api/webhooks/easebuzz` → mark paid → convert reservations → nectar outbox → Unicommerce if configured → SMTP |
| Cron | Real job runners (auth required); release reservations + Shopify sync work without Uni |
| Observability | Structured logger + Sentry wrapper (`@sentry/nextjs`) |

## Blockers → status

| # | Blocker | Status |
| - | ------- | ------ |
| 1 | JSON DB | **DONE** for orders/cart/catalog path (Supabase). Legacy JSON remains only as offline fallback for register when Supabase down |
| 2 | No RLS | **PARTIAL** — additive SQL in `00002_playr_nectar_outbox_rls.sql` (OWNER must apply). Live anon attack tests pass for orders insert / profile privilege |
| 3 | localStorage cart | **DONE** hybrid — guest local; auth syncs to DB; checkout never trusts client prices |
| 4 | Reservations | **DONE** — `reserve_inventory` RPC + convert + cron release |
| 5 | Unicommerce | **CODE DONE** — live blocked on credentials |
| 6 | Easebuzz creds | **OWNER ACTION REQUIRED — EASEBUZZ CREDENTIALS** |
| 7 | NECTAR allowlist | Outbox + flush cron; API URL present; signing secret / playr allowlist OWNER |
| 8 | Cron skipped | **DONE** — real execution (empty queues may still skip) |
| 9 | OAuth | **CODE DONE** — needs Google/Facebook console + prod domain |
| 10 | Sentry/SMTP | **CODE DONE** — needs DSN / SMTP env |
| 11 | Deploy/smoke | Local smoke PASS for health + cron auth + reservation release. Production deploy OWNER |

## Owner-only (cannot fake)

1. Apply SQL: `apps/playr/supabase/migrations/00002_playr_nectar_outbox_rls.sql`
2. PlayR Easebuzz merchant key/salt (`EASEBUZZ_ENV=prod`)
3. PlayR Unicommerce channel/facility credentials
4. NECTAR `playr` allowlist for `purchase.completed` + `NECTAR_SIGNING_SECRET`
5. Production DNS/hosting deploy + env vars
6. Google/Facebook OAuth redirect URLs → `{PROD}/auth/callback` and NextAuth callbacks
7. SMTP + `TRANSACTIONAL_FROM_EMAIL`
8. Sentry project DSN

## Completion status

| Area | Status |
| ---- | ------ |
| Code commerce path | Done |
| SMTP | Verified (verify + send) |
| NECTAR signing env | Set |
| Migration 00002 | **Owner must apply** (no DATABASE_URL) |
| Easebuzz / Unicommerce / Sentry / OAuth / prod deploy | **Owner** |
| Verdict | **CONDITIONALLY PRODUCTION READY** — see `PLAYR_PRODUCTION_FINAL_REPORT.md` + `OWNER_PRODUCTION_ACTIONS.md` |
