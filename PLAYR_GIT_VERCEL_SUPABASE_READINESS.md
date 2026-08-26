# PLAYR — Git / Vercel / Supabase Readiness

**Date:** 2026-08-26  
**Repo:** `C:\Users\pc\Downloads\playr-frontend\playr-frontend`  
**HEAD:** `98f864455366933442d778da5034d5ddbf2561a3` (`main` = `origin/main`)  
**Remote:** `https://github.com/qalalabsCAPTN/playr-frontend.git`  
**Mode:** audit only. No commit, push, deploy, Vercel/Supabase writes, secret rotation, or app code change.

---

# Executive Verdict

This repo **builds**. It is **not** a production commerce backend. Commerce lives in `db_store.json` + in-memory fallback. Supabase is optional personalization-image upload only. Copying an old Supabase project would not become the store.

GitHub already has `98f8644`. The working tree has uncommitted storefront/E2E work plus untracked source that those diffs import. Pushing a partial commit would break the build.

---

## Git

**Push readiness:** `YES AFTER CLEANUP`

`main` matches `origin/main`. Nothing new is on GitHub until a commit happens.

**Blockers for the next push (not for HEAD, which is already remote):**

1. Untracked `commerce-bridge.ts`, `payment-mode.ts`, `site-origin.ts` are imported by modified files. Commit them **with** the 19 modified files, or the tree does not typecheck.
2. Do not commit `apps/playr/.env.local` (already gitignored — keep it that way).
3. Do not commit `db_store.json` (already gitignored).
4. Recommend not committing local `PLAYR_*.md` reports (machine paths) or `.claude/`.
5. Making the GitHub repo **public** while seed admin/user passwords and unauthenticated `/api/admin/*` exist is a security issue. Private push after cleanup is acceptable.

---

## Secrets

No live secret **values** printed. No JWT/private-key blobs found in tracked source.

| FILE | VARIABLE / SECRET TYPE | TRACKED OR UNTRACKED | SAFE / UNSAFE |
| ---- | ---------------------- | -------------------- | ------------- |
| `apps/playr/.env.local` | `AUTH_SECRET` | untracked (gitignore) | **SAFE** for git |
| `apps/playr/.env.local` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | untracked | **SAFE** for git |
| `apps/playr/.env.local` | `SUPABASE_SERVICE_ROLE_KEY` | untracked | **SAFE** for git; **unused in code** |
| `apps/playr/.env.local` | `NECTAR_PLATFORM_TOKEN` | untracked | **SAFE** for git; **unused in code** |
| `apps/playr/.env.local` | `CCAVENUE_ACCESS_CODE`, `CCAVENUE_WORKING_KEY` | untracked | **SAFE** for git; **unused in code** |
| `apps/playr/.env.local` | `NEXT_PUBLIC_RAZORPAY_KEY` | untracked | **SAFE** for git |
| `apps/playr/.env.example` | placeholder `AUTH_SECRET`, Razorpay mock key, fake CCAvenue/CMS tokens | **tracked** | **SAFE** (placeholders) |
| `apps/playr/src/lib/auth.ts` | hardcoded NextAuth fallback secret | **tracked** | **UNSAFE** in production if `AUTH_SECRET` unset |
| `apps/playr/src/app/api/webhooks/payment/route.ts` | hardcoded `development_webhook_secret` fallback | **tracked** | **UNSAFE** if live Razorpay webhooks used |
| `packages/nectar-core/src/db/db.ts` | seed user passwords in `DEFAULT_USERS` | **tracked** (already on `origin/main`) | **UNSAFE** for production / public preview |

`.env`, `.env.production`, Easebuzz, Unicommerce, `NECTAR_SIGNING_SECRET`, `PLATFORM_TOKEN_STREETPLAYR`, `NECTAR_API_URL`: **not present** in this repo’s env files or code.

Local `.env.local` key names (presence only):  
`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_TENANT_ID`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_NECTAR_BFF_URL`, `NECTAR_CORE_API_URL`, `WALLET_API_URL`, `REWARDS_API_URL`, `NECTAR_PLATFORM_TOKEN`, `AUTH_SECRET`, `NEXT_PUBLIC_AUTH_DOMAIN`, `NEXT_PUBLIC_AUTH_CLIENT_ID`, `NEXT_PUBLIC_RAZORPAY_KEY`, `CCAVENUE_ACCESS_CODE`, `CCAVENUE_WORKING_KEY`, `CMS_GRAPHQL_ENDPOINT`, `LOGISTICS_API_URL`, `NEXT_PUBLIC_DEMO_MODE`.

---

## Gitignore

Root `.gitignore` exists. No `apps/playr/.gitignore`. No package-level ignores.

| Path | Currently ignored? | Recommend |
| ---- | ------------------ | --------- |
| `.env.local` / `.env*.local` listed names | **yes** | keep |
| `.env.production` | **yes** | keep |
| `.vercel` | **yes** | keep |
| `.next/` | **yes** | keep |
| `.turbo/` | **yes** | keep |
| `node_modules/` | **yes** | keep |
| `db_store.json` | **yes** | keep |
| `*.tsbuildinfo` | **yes** | keep |
| npm/pnpm/yarn debug logs | **yes** | add generic `*.log` if wanted |
| `.claude/` | **no** | **add ignore** |
| `PLAYR_*.md` local reports | **no** | ignore or leave untracked |
| coverage / playwright artifacts | **no** (no test runner) | add when tests exist |

Do **not** ignore `.env.example`.

Verified: `git check-ignore` hits `.env.local`, `db_store.json`, `.vercel`, `.next`, `.turbo`, `node_modules`.

---

## Build

Repo scripts differ from the prompt. Used actual scripts. **No code was changed to pass.**

| Check | Command | Result |
| ----- | ------- | ------ |
| Install | `pnpm install --frozen-lockfile` | **PASS** |
| TypeScript (canonical) | `pnpm type-check` (turbo, 3 packages) | **PASS** |
| `pnpm exec tsc --noEmit` at repo root | root `tsconfig.json` has no `paths` / app includes | **FAIL** — `@/*` unresolved. **Not the project typecheck.** Ignore as a Vercel signal. |
| Tests | `pnpm vitest run` | **FAIL** — `vitest` not installed; no test script |
| Build (Vercel-shaped) | `pnpm run build --filter=playr` | **PASS** (Next.js 15.5.18, 40 routes) |

**WARNING:** `engines.node` is `>=20 <23`; this machine is **Node 24**. pnpm prints `Unsupported engine`. `.nvmrc` is `20`. Pin Vercel to 20.

**WARNING:** Next build logged ESLint `@next/next/no-img-element` on several Bluorng `<img>` tags. Non-blocking.

**WARNING:** Local production build loaded `apps/playr/.env.local`. Vercel will not have that file unless env vars are set in the project.

---

## Vercel

### Preview readiness

**NO** as a **public** preview URL.

Build would succeed. Public preview is unsafe: seed logins in source, `/api/admin/*` has **no** `requireSession` (only identity/order user routes do). `/admin` only redirects logged-out users to `/login` — any session is enough.

If Vercel Deployment Protection (password/SSO) is on, preview is a UI sandbox only. That setting was **NOT VERIFIED**.

### Production readiness

**BLOCKED**

### Required environment variables (if anyone deploys anyway)

Must set:

| Variable | Why |
| -------- | --- |
| `AUTH_SECRET` | NextAuth; fallback in source is a known default |
| `NEXTAUTH_URL` or `NEXT_PUBLIC_SITE_URL` | production callback origin |
| `NEXT_PUBLIC_PAYMENT_MODE=mock` | do not set `production` |

Optional (personalization upload only):

| Variable | Why |
| -------- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | storage client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | storage client |

Do **not** need for this app’s current code: Easebuzz, Unicommerce, `NECTAR_API_URL`, `NECTAR_SIGNING_SECRET`, `PLATFORM_TOKEN_STREETPLAYR`, `SUPABASE_SERVICE_ROLE_KEY`.

---

## Database

### Actual data sources

| Domain | Current Source | Production-ready? |
| ---------------- | -------------- | ----------------- |
| Products (Home/collections/Bluorng PDP) | `apps/playr/src/lib/bluorng-data.ts` (static) | UI yes / commerce no |
| Products (Nectar PDP / `/api/products`) | `db_store.json` seed `DEFAULT_PRODUCTS` + optional `playr.in` Shopify scrape | no |
| Inventory | seed numbers in JSON DB; Shopify mapper fakes `10` | no |
| Customers | JSON DB `users` (plaintext password) | no |
| Orders | JSON DB `orders` via `POST /api/orders` | no (Vercel: memory, not durable) |
| Payments | mock/COD/test Razorpay gate; live Razorpay disabled in `payment.ts` | mock only |
| Rewards | JSON DB user `xp` / `rewardsPoints`; local 10% on order | no |
| Wishlist | browser `localStorage` (`playr_wishlist`) | client-only |
| Cart | browser `localStorage` (`playr_cart`) | client-only |
| Personalizations | JSON DB records; images → Supabase bucket `personalizations` **or** `public/personalization` filesystem | upload on Vercel fails without Supabase; local fs not serverless-safe |

`db_store.json` is the **runtime commerce store on disk in development**. It is **not** production storage. On `process.env.VERCEL`, writes are skipped; state is **per-instance memory** seeded from `INITIAL_DB_STATE`. Lambdas do not share orders.

### `db_store.json` vs Vercel

Required at runtime **locally** (gitignored file, created on first write).

On Vercel: **not writable**. Code already branches on `VERCEL` and uses memory. Compatible with serverless **only as a demo**. Incompatible with real orders, accounts, admin mutations.

### Supabase usage

See tables below. Not the commerce DB.

---

## Supabase Migration

**Should the old database be copied?** `NOT YET` (code evidence). Old project identity: `NOT VERIFIED`.

Evidence:

1. No `supabase/` folder, no SQL, no migrations, no RPC calls, no `.from(table)` queries in this repo.
2. `createClient` only in `packages/nectar-core/src/db/db.ts` with **anon** key.
3. Only usage: `supabase.storage.from('personalizations').upload` + `getPublicUrl` in `POST /api/personalizations/upload`. Fallback is local `public/personalization`.
4. `SUPABASE_SERVICE_ROLE_KEY` is in local env and **never read**.
5. Commerce/auth/orders are JSON DB, not Postgres.
6. Copying an old Supabase DB would **not** populate PlayR orders/users. It would add a second unused source of truth unless new code is written (out of scope).

Whether local `NEXT_PUBLIC_SUPABASE_URL` is the “old” PlayR project: **NOT VERIFIED** (value not inspected beyond “present”).

---

## Security

Genuine blockers only:

1. **P0** `/api/admin/*` unauthenticated. GET orders/customers/coupons/CMS and POST mutations do not call `requireSessionUserId`.
2. **P0** Seed credentials in tracked `db.ts` (`user@playr.in` / `admin@playr.in` and plaintext passwords). `authorize()` compares password in cleartext.
3. **P0** Vercel orders/users/admin writes are non-durable (memory). Looks like success, then evaporates. Data corruption / false confirmation.
4. **P1** NextAuth `AUTH_SECRET` fallback if unset.
5. **P1** Personalization fallback `fs.writeFileSync` under `public/` — EROFS on Vercel if Supabase upload fails.

Not inflated: Easebuzz/Unicommerce/NECTAR HMAC absence is a **product-stack** gap, not a GitHub secret leak.

---

## Final Decisions

### GitHub

`YES AFTER CLEANUP`

### Vercel Preview

`NO`

### Vercel Production

`BLOCKED`

### Supabase Migration

`NOT YET`

---

## Exact Next Steps

Smallest safe sequence. Do **not** do these until authorized. This audit did not do them.

1. Add `.claude/` (and optionally `PLAYR_*.md`) to `.gitignore`. Do not commit `.env.local`.
2. One commit of the E2E source group: 19 modified files + `commerce-bridge.ts` + `payment-mode.ts` + `site-origin.ts` + `scripts/verify-commerce-bridge.mjs`. Leave reports untracked unless you want them in git.
3. Keep GitHub **private** until admin APIs are session-gated and seed passwords are not production logins.
4. Do **not** deploy production. Do **not** copy old Supabase.
5. If a protected preview is needed later: pin Node 20, set `AUTH_SECRET` + site URL, keep `NEXT_PUBLIC_PAYMENT_MODE=mock`, enable Vercel Deployment Protection.
6. Production later requires a real DB (not `db_store.json`), auth that is not plaintext JSON, and payment/warehouse systems that this repo does not implement.

---

# Part 1 — Working tree (classify)

HEAD already on origin. Dirty tree:

### Modified tracked (COMMIT as one group with untracked source)

| File | Class |
| ---- | ----- |
| `apps/playr/.env.example` | **COMMIT** (docs only; no live secrets) |
| `apps/playr/src/app/account/layout.tsx` | **COMMIT** |
| `apps/playr/src/app/account/wishlist/page.tsx` | **COMMIT** |
| `apps/playr/src/app/actions/payment.ts` | **COMMIT** |
| `apps/playr/src/app/api/[[...path]]/route.ts` | **COMMIT** |
| `apps/playr/src/app/api/auth/[...nextauth]/route.ts` | **COMMIT** |
| `apps/playr/src/app/api/webhooks/payment/route.ts` | **COMMIT** |
| `apps/playr/src/app/collections/[slug]/page.tsx` | **COMMIT** |
| `apps/playr/src/components/account/AccountProvider.tsx` | **COMMIT** |
| `apps/playr/src/components/auth/LoginModal.tsx` | **COMMIT** |
| `apps/playr/src/components/bluorng/CartContext.tsx` | **COMMIT** |
| `apps/playr/src/components/bluorng/Header.tsx` | **COMMIT** |
| `apps/playr/src/components/commerce/CheckoutProvider.tsx` | **COMMIT** |
| `apps/playr/src/components/commerce/CommerceProvider.tsx` | **COMMIT** |
| `apps/playr/src/components/layout/MobileNavDock.tsx` | **COMMIT** |
| `apps/playr/src/lib/auth.ts` | **COMMIT** |
| `packages/nectar-core/src/adapters/identity.ts` | **COMMIT** |
| `packages/nectar-core/src/commerce/account.ts` | **COMMIT** |
| `packages/nectar-core/src/db/db.ts` | **COMMIT** (removes HEAD Desktop path) |

### Untracked source (COMMIT with the group above)

| File | Class |
| ---- | ----- |
| `apps/playr/src/lib/commerce-bridge.ts` | **COMMIT** |
| `apps/playr/src/lib/payment-mode.ts` | **COMMIT** |
| `apps/playr/src/lib/site-origin.ts` | **COMMIT** |
| `scripts/verify-commerce-bridge.mjs` | **COMMIT** |

### Untracked reports (KEEP local / IGNORE git)

| File | Class |
| ---- | ----- |
| `PLAYR_CATALOG_SOURCE_ANALYSIS.md` | **KEEP** / **IGNORE** |
| `PLAYR_E2E_BLOCKER_FIX_REPORT.md` | **KEEP** / **IGNORE** |
| `PLAYR_FINAL_PRODUCTION_PREFLIGHT.md` | **KEEP** / **IGNORE** (contains local Desktop paths) |
| `PLAYR_FULL_E2E_COMMERCE_TEST_REPORT.md` | **KEEP** / **IGNORE** |
| `PLAYR_FUNCTIONAL_COMPLETION_REPORT.md` | **KEEP** / **IGNORE** |
| `PLAYR_GIT_VERCEL_SUPABASE_READINESS.md` | **KEEP** / **IGNORE** (this file) |

### Local-only / generated (do not commit)

| File | Class |
| ---- | ----- |
| `apps/playr/.env.local` | **IGNORE** (exists; gitignored) |
| `db_store.json` | **IGNORE** (exists; gitignored) |
| `apps/playr/.next/` | **IGNORE** |
| `.turbo/` | **IGNORE** |
| `node_modules/` | **IGNORE** |
| `.claude/` | **IGNORE** (exists; **not** in `.gitignore` — add it) |

Staged: **none**. `git diff --cached` empty.

HEAD `db.ts` still contains `path.join('c:', 'Users', 'pc', 'Desktop', 'playR', 'db_store.json')` for **non-Vercel** when cwd `db_store.json` is missing. Working-tree `db.ts` removes that. On Vercel, HEAD uses `../../db_store.json` then memory — Desktop path is **not** used when `VERCEL` is set. Still do not ship HEAD’s Desktop fallback as canonical.

---

# Part 5 — Environment variable matrix

| Variable | Used Where | Local | Vercel Required | Secret? | Status |
| -------- | ---------- | ----- | --------------- | ------- | ------ |
| `AUTH_SECRET` | `lib/auth.ts` | present | **yes** (prod/preview) | yes | **USED IN CODE** |
| `NEXTAUTH_URL` | auth route, `site-origin.ts` | optional | **yes** in production | no | **USED IN CODE** |
| `NEXT_PUBLIC_SITE_URL` | auth origin fallback | present | **yes** if no `NEXTAUTH_URL` | no | **USED IN CODE** |
| `NEXT_PUBLIC_PAYMENT_MODE` | `payment-mode.ts` | **absent** (defaults mock) | set `mock` | no | **USED IN CODE** (untracked file) |
| `NEXT_PUBLIC_RAZORPAY_KEY` | checkout + payment-mode | present | only if test/live Razorpay | public key | **USED IN CODE** |
| `RAZORPAY_SECRET` | `payment.ts` live verify | absent | only if live Razorpay | yes | **USED IN CODE**; live path throws |
| `RAZORPAY_WEBHOOK_SECRET` | payment webhook | absent | only if live webhooks | yes | **USED IN CODE** (dev fallback) |
| `NEXT_PUBLIC_SUPABASE_URL` | `db.ts` client | present | only for personalization upload | no | **USED IN CODE** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `db.ts` client | present | only for personalization upload | yes (anon) | **USED IN CODE** |
| `SUPABASE_SERVICE_ROLE_KEY` | — | present | no | yes | **DOCUMENTED BUT UNUSED** |
| `NEXT_PUBLIC_NECTAR_API_URL` | `tenant.ts` | **absent** | no (wrong contract anyway) | no | **USED IN CODE** |
| `NEXT_PUBLIC_BRAND_ID` | `tenant.ts` | absent (default `playr`) | no | no | **USED IN CODE** |
| `NEXT_PUBLIC_DEMO_MODE` | `demo/config.ts` | present | no | no | **USED IN CODE** |
| `PLAYR_DB_PATH` | working-tree `db.ts` | absent | no | no | **USED IN CODE** (uncommitted) |
| `VERCEL` | `db.ts` read-only branch | platform | set by Vercel | no | **USED IN CODE** |
| `NODE_ENV` | payment-mode, auth | platform | set by Vercel | no | **USED IN CODE** |
| `NECTAR_API_URL` | — | absent | no | no | **DOCUMENTED BUT UNUSED** (not even in `.env.example`) |
| `NECTAR_SIGNING_SECRET` | — | absent | no | yes | **DOCUMENTED BUT UNUSED** |
| `PLATFORM_TOKEN_STREETPLAYR` | — | absent | no | yes | **DOCUMENTED BUT UNUSED** |
| Easebuzz `EASEBUZZ_*` | — | absent | no | yes | **unused** — not this app |
| Unicommerce `UNICOMMERCE_*` | — | absent | no | yes | **unused** — not this app |
| `NEXT_PUBLIC_TENANT_ID` | `.env.example`, `ENVIRONMENT.md` | present | no | no | **DOCUMENTED BUT UNUSED** |
| `NEXT_PUBLIC_NECTAR_BFF_URL` | example / ENVIRONMENT.md | present | no | no | **DOCUMENTED BUT UNUSED** |
| `NECTAR_CORE_API_URL` | example / ENVIRONMENT.md | present | no | no | **DOCUMENTED BUT UNUSED** |
| `WALLET_API_URL` | example / ENVIRONMENT.md | present | no | no | **DOCUMENTED BUT UNUSED** |
| `REWARDS_API_URL` | example | present | no | no | **DOCUMENTED BUT UNUSED** |
| `LOGISTICS_API_URL` | example | present | no | no | **DOCUMENTED BUT UNUSED** |
| `CMS_GRAPHQL_ENDPOINT` | example | present | no | no | **DOCUMENTED BUT UNUSED** |
| `CMS_PREVIEW_TOKEN` | example | absent | no | yes | **DOCUMENTED BUT UNUSED** |
| `NEXT_PUBLIC_CCAVENUE_KEY` | example / ENVIRONMENT.md | absent | no | public | **DOCUMENTED BUT UNUSED** |
| `CCAVENUE_ACCESS_CODE` | example | present | no | yes | **DOCUMENTED BUT UNUSED** |
| `CCAVENUE_WORKING_KEY` | — | present | no | yes | **unused** |
| `NEXT_PUBLIC_ANALYTICS_WRITE_KEY` | example / ENVIRONMENT.md | absent | no | no | **DOCUMENTED BUT UNUSED** |
| `NEXT_PUBLIC_AUTH_DOMAIN` | example / ENVIRONMENT.md | present | no | no | **DOCUMENTED BUT UNUSED** (Credentials provider only) |
| `NEXT_PUBLIC_AUTH_CLIENT_ID` | example / ENVIRONMENT.md | present | no | no | **DOCUMENTED BUT UNUSED** |
| `NECTAR_PLATFORM_TOKEN` | — | present | no | yes | **unused** |

`apps/playr/ENVIRONMENT.md` over-states “Required **Yes**” for BFF microservice URLs the app never reads.

---

# Part 6 — Vercel structure

| Item | Finding |
| ---- | ------- |
| Root `vercel.json` | `buildCommand`: `pnpm run build --filter=playr`; `installCommand`: frozen lockfile; `outputDirectory`: `apps/playr/.next`; framework Next.js. Matches a **repo-root** Vercel project. |
| `apps/playr/vercel.json` | `cd ../.. && pnpm run build --filter=playr`; output `.next`. For **app-as-root** only. Two files — pick one project root. |
| Node | `.nvmrc` = **20**. `package.json` engines `<23`. Pin 20.x on Vercel. |
| Workspace | pnpm `apps/*` + `packages/*`. `transpilePackages`: `@playr/ui`, `@playr/nectar-core`. |
| Images | `playr.in`, `cdn.shopify.com`, `*.shopify.com`, `cdn.shopifycloud.com`, `lh3.googleusercontent.com`, `images.unsplash.com`, `assets.nectar.internal`. |
| API | catch-all `app/api/[[...path]]`, NextAuth, Razorpay webhook. No Easebuzz/Unicommerce routes. |
| Server/client | `db.ts` imports `fs`; webpack client fallback `fs: false`. Orders API is server. |
| Filesystem | `saveDbData` no-op on Vercel. Personalization fallback writes `public/personalization`. |
| Absolute paths | **HEAD** still has Desktop `playR` fallback (non-Vercel). **Working tree** removes it. `scripts/verify-commerce-bridge.mjs` asserts no `C:/Users/pc/Desktop` in `db.ts`. |
| Dev-only | NextAuth localhost origin bind; payment mock in non-production. |

This CLI’s Vercel account (`qalalabs`) has **no** PlayR project. Production env **NOT VERIFIED**.

---

# Part 7 — Supabase feature table

| Supabase Feature | Used by PlayR? | Files | Required for production? |
| ---------------- | -------------- | ----- | ------------------------ |
| Postgres / commerce DB | **no** | — | no |
| Auth | **no** (NextAuth + JSON users) | `lib/auth.ts` | no |
| Storage | **yes, optional** | `db.ts` client; `route.ts` `personalizations` bucket | only if jersey-image upload must work on serverless |
| Personalization metadata | **no** (JSON DB) | `createDbPersonalization` | no |
| Analytics | **no** | — | no |
| Realtime / RLS / RPC | **no** | — | no |
| Service role | env present, **code unused** | `.env.local` only | no |

---

# Part 8 — Old Supabase vs this repo

| Question | Answer |
| -------- | ------ |
| Does this repo reference the old Supabase project? | Local env has a URL **present**. Project id **NOT VERIFIED**. Code has **no hardcoded** `*.supabase.co`. |
| Migrations in repo? | **no** |
| Tables PlayR expects? | **none** via PostgREST. Storage bucket name `personalizations` only. |
| RPCs? | **no** |
| Storage buckets? | `personalizations` (code string) |
| Supabase only for personalization uploads? | **yes** |
| Commerce from `db_store.json`? | **yes** (plus Bluorng static + Shopify scrape) |
| Would copying old DB create a second source of truth? | **yes**, and this app would **not read** the copied tables |

---

# Part 10 — Deployment blockers

### P0

- Admin API unauthenticated.
- Seed plaintext logins in source; NextAuth equality check.
- Vercel JSON DB is memory-only — orders/accounts do not persist.

### P1

- `AUTH_SECRET` fallback.
- Personalization local-fs fallback on Vercel.
- GitHub deploy of **partial** working tree (modified files without untracked libs) fails typecheck/build.
- No durable catalog/inventory/payments/warehouse.

### P2

- Node engines vs local Node 24; pin 20 on Vercel.
- Dual `vercel.json`.
- `ENVIRONMENT.md` / `.env.example` list unused microservice vars.
- ESLint `<img>` warnings.
- HEAD Desktop path leftover until working-tree `db.ts` is committed.

### P3

- No vitest.
- Root `tsc --noEmit` is the wrong command.
- `.claude/` not ignored.
- Local reports untracked.

---

# Part 11–13 — Decisions (repeat)

| Decision | Answer |
| -------- | ------ |
| Safe to push to GitHub? | **YES AFTER CLEANUP** |
| Safe Vercel Preview? | **NO** |
| Safe Vercel Production? | **BLOCKED** |
| Copy old Supabase? | **NOT YET** (project match **NOT VERIFIED**) |

HEAD `98f8644` is already on `origin/main`. Cleanup applies to the **next** commit and to any public/preview exposure.

No commit. No push. No deploy. No Vercel/Supabase mutation.
