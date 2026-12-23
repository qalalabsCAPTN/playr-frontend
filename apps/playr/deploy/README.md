# PlayR Cloud Run / Uniware connection pack

**GCP project:** `streetplayr-production`  
**Cloud Run service:** `playr` → `https://playr-ryxz4ibsba-el.a.run.app`  
**Region:** `asia-south1`  
**Brand:** `playr` (Uniware Brand gate = `playR`, exclude `playR STREET`)

Shared Uniware tenant with StreetPlayR (`https://playr.unicommerce.com`, facility `playR_Delhi`, SOAP).  
**Must stay isolated:** channel code, API/channel passwords, webhook secret, cron secret, brand filter.

## Do not

- Deploy onto Cloud Run service `streetplayr`
- Reuse StreetPlayR `CRON_SECRET`, channel password, or webhook secret
- Enable `DEMO_INVENTORY_MODE=true` in production
- Point Uniware brand filter at `playR STREET`

## Uniware admin (owner)

1. API user for playR (prefer separate from `streetplayr`)
2. Channel for playR website (prefer not `CUSTOM`)
3. Confirm SKUs use Brand = `playR` (not `playR STREET`)
4. Channel callbacks → playR domain:
   - Auth: `https://<playr-domain>/authToken`
   - Inventory: `https://<playr-domain>/updateInventory`
   - Status (optional): `https://<playr-domain>/api/webhooks/unicommerce`

Aliases also exist: `/api/channel/*`, `/api/unicommerce/*`.

## Env (Cloud Run)

```
UNICOMMERCE_API_URL=https://playr.unicommerce.com
UNICOMMERCE_USERNAME=<playr-api-user>
UNICOMMERCE_PASSWORD=<playr-api-password>
UNICOMMERCE_FACILITY_CODE=playR_Delhi
UNICOMMERCE_CHANNEL_CODE=<playr-channel-code>
UNICOMMERCE_TRANSPORT_MODE=SOAP
DEMO_INVENTORY_MODE=false
UNICOMMERCE_CHANNEL_USERNAME=<playr-channel-user>
UNICOMMERCE_CHANNEL_PASSWORD=<dedicated-channel-password>
UNICOMMERCE_CHANNEL_SECRET=<playr-hmac-salt>   # not streetplayr-uniware-channel
UNICOMMERCE_WEBHOOK_SECRET=<dedicated-webhook-secret>
CRON_SECRET=<dedicated-cron-secret>
NEXT_PUBLIC_BRAND_ID=playr
```

Secret Manager names (create if missing):

| Env var | Secret name |
|---------|-------------|
| `AUTH_SECRET` | `playr-auth-secret` |
| `CRON_SECRET` | `playr-cron-secret` |
| `UNICOMMERCE_PASSWORD` | `playr-uniware-password` |
| `UNICOMMERCE_CHANNEL_PASSWORD` | `playr-uniware-channel-password` |
| `UNICOMMERCE_CHANNEL_SECRET` | `playr-uniware-channel` |
| `UNICOMMERCE_WEBHOOK_SECRET` | `playr-uniware-webhook` |
| `EASEBUZZ_MERCHANT_KEY` | `playr-easebuzz-key` |
| `EASEBUZZ_SALT` | `playr-easebuzz-salt` |
| `NECTAR_SIGNING_SECRET` | `playr-nectar-signing-secret` (or bind existing playr platform token) |

NECTAR Core (non-secret, set by `cloudbuild.yaml` `--update-env-vars`):

| Env var | Value |
|---------|-------|
| `NECTAR_CORE_API_URL` | `https://nectar-core-api-ryxz4ibsba-el.a.run.app` |
| `NECTAR_API_URL` | same Core URL (legacy fallback alias) |

Do **not** point at HTML `nectar-api`. Signing secret must already be on the Cloud Run service before/after build.

## Cloud Run timeout

Product sync can exceed 1 minute. Set request timeout to **900s** (StreetPlayR pattern):

```bash
gcloud run services update playr \
  --project=streetplayr-production \
  --region=asia-south1 \
  --timeout=900
```

`cloudbuild.yaml` already deploys with `--timeout=900`.

## Cloud Scheduler

Script: `node apps/playr/scripts/ensure-playr-crons.cjs`  
Requires `CRON_SECRET` or `apps/playr/.cron-tmp`.  
Header: `Authorization: Bearer <CRON_SECRET>`.

| Job | Path | Schedule | Attempt deadline |
|-----|------|----------|------------------|
| playr-sync-products | `/api/cron/sync-products` | `*/5 * * * *` | 900s |
| playr-sync-inventory | `/api/cron/sync-inventory` | `*/5 * * * *` | 540s |
| playr-sync-order-status | `/api/cron/sync-order-status` | `*/5 * * * *` | 540s |
| playr-sync-returns | `/api/cron/sync-returns` | `*/15 * * * *` | 540s |
| playr-reconciliation | `/api/cron/reconciliation` | `0 * * * *` | 540s |
| playr-release-expired-reservations | `/api/cron/release-expired-reservations` | `*/5 * * * *` | 320s |
| playr-flush-nectar-outbox | `/api/cron/flush-nectar-outbox` | `*/10 * * * *` | 320s |

## Go-live verification (order)

1. `GET /api/health` → `integrations.unicommerce` true, `demoMode` false
2. `GET /api/cron/sync-products` + Bearer → only `playR` brand (no `playR STREET`)
3. `GET /api/cron/sync-inventory` + Bearer → stock updates
4. Paid test order → Uniware sale order under playR channel
5. Qty change in Uniware → playR PDP within cron/push window
6. Mark shipped in Uniware → playR order status updates

## Build / deploy

Suggested (PlayR custom website project — matches `apps/playr/cloudbuild.yaml`):

```bash
gcloud builds submit --project=playr-custom-website \
  --config=apps/playr/cloudbuild.yaml \
  --substitutions=_SERVICE=playr-custom-website,_REGION=asia-south1,_REPO=playr-docker,_SITE_URL=https://playr-custom-website-288795465464.asia-south1.run.app,_NECTAR_CORE_API_URL=https://nectar-core-api-ryxz4ibsba-el.a.run.app
```

Ensure `NECTAR_SIGNING_SECRET` is already set on the Cloud Run service before/after (not in YAML).

Local image check:

```bash
docker build -f apps/playr/Dockerfile -t playr-storefront:local .
```

**Deploy gate:** do not bind `streetplayr-easebuzz-*` as PlayR merchant. Prefer payments unconfigured (503) over shared merchant keys.

## Domain cutover

`playr.in` currently Shopify. Cutover only after healthy revision + owner OK + Easebuzz/Auth callbacks on final domain.
