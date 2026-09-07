# OWNER ACTION REQUIRED — PlayR last mile

Agent has no access to close these. Provide each item; agent will configure, verify, and run E2E.

---

### 1. DATABASE
Supabase project `sayxtpglwjiinnrftifq` → SQL Editor → run:

`apps/playr/supabase/migrations/00002_playr_nectar_outbox_rls.sql`

Or set `DATABASE_URL` and run `node apps/playr/scripts/apply-00002-migration.cjs`.

Prove: `select id from nectar_outbox limit 1;` (no `PGRST205`).

---

### 2. EASEBUZZ (PlayR merchant only)
```env
EASEBUZZ_MERCHANT_KEY=...
EASEBUZZ_SALT=...
EASEBUZZ_ENV=prod
```

---

### 3. UNICOMMERCE (PlayR only — not StreetPlayR / not `CUSTOM`)
```env
UNICOMMERCE_API_URL=https://playr.unicommerce.com
UNICOMMERCE_USERNAME=...
UNICOMMERCE_PASSWORD=...
UNICOMMERCE_FACILITY_CODE=...
UNICOMMERCE_CHANNEL_CODE=...
UNICOMMERCE_WEBHOOK_SECRET=...
```

---

### 4. NECTAR API DEPLOYMENT
Redeploy `@nectar/api` (`Streetplayr with nectar/Nectar 2.0/apps/api`) to GCP project that owns service `nectar-api` (project number `1081952187019`), **or** give a working base URL.

Prove: `POST <BASE>/v1/events` → JSON **202**; replay → **duplicate**.

Then:
```env
NECTAR_API_URL=https://<that-base>
```
(Signing secret for `playr` already configured.)

`gcloud auth login` as `tech@playr.in` if that account owns the project.

---

### 5. SENTRY
```env
SENTRY_DSN=...
```

---

### 6. OAUTH + domain
Google + Facebook production clients.  
Callback: `https://<REAL_PLAYR_DOMAIN>/auth/callback`

---

### 7. PLAYR HOSTING / DNS
| Current | Reality |
|---------|---------|
| `playr.in` | Shopify — do not overwrite with this Next app unless intentional cutover |
| `playr.store` | Parked |
| Vercel `qalalabs` | No PlayR project |

Create PlayR Vercel (or other) project, root `apps/playr`, attach domain, set env, deploy, cron with `Authorization: Bearer $CRON_SECRET`.

---

After the above: agent runs payment → webhook → inventory → Unicommerce → NECTAR → SMTP, then webhook replay, then marks **PRODUCTION READY** only if that chain passes.
