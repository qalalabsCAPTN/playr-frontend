# PlayR Production Readiness — Implementation Notes

Generated during production hardening of `playr-frontend`.

## Architecture reality

This repository was a Bluorng UI storefront on a JSON-file BFF + mock Razorpay path.
StreetPlayR (`streetplayr - open code`) is the reference for Easebuzz + Unicommerce + Supabase + NECTAR contracts.

PlayR brand/UI is preserved. Production contracts were ported where possible without copying StreetPlayR secrets.

## Implemented in this pass

- Server-authoritative totals (`lib/commerce/totals.ts`) — GST extracted from inclusive MRP
- Easebuzz client + webhook (`lib/easebuzz`, `/api/webhooks/easebuzz`)
- Checkout quote + create APIs (`/api/checkout/quote`, `/api/checkout/create`)
- Direct `POST /api/orders` disabled (410)
- Checkout UI: Easebuzz + COD only; server quote breakdown
- Platform id `playr` on orders + NECTAR purchase emitter
- Env validation + `/api/health` presence checks
- Cron routes with `CRON_SECRET` (scaffold until Unicommerce SoR)
- Security headers, robots, sitemap, `/home` → `/` middleware
- Password hashing for new registrations; privilege stripping on user updates
- Vitest unit tests for totals + Easebuzz hash

## Still blocked (owner / infra)

See final report OWNER ACTION REQUIRED.
