# Move from Vercel to Cloudflare Pages (free, commercial use allowed)

Everything is prepared on branch `feat/cloudflare-pages`; the live site on Vercel is untouched until the domain is switched.

What was added: `functions/` + `cf/adapter.js` (runs the same `api/*.js` handlers on Cloudflare Pages Functions, with a Cache API layer for `s-maxage`),
`wrangler.toml` (nodejs_compat), `public/_headers`, `.github/workflows/cron.yml` (daily backup + weekly Telegram, replaces Vercel cron).

Steps (about 30 minutes, no downtime):
1. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git -> repo `doc-rate-bd`, branch `feat/cloudflare-pages` (later `main`). Build command `npm run build`, output folder `dist`.
2. Settings -> Environment variables (Production): copy every variable from Vercel (STORE, SUPABASE_*, SUPABASE2_*, ADMIN_*, CRON_SECRET, VAPID_*, GOOGLE_*, TELEGRAM_* ...). Settings -> Functions -> Compatibility flags: `nodejs_compat` (also in wrangler.toml).
3. Open the `*.pages.dev` address and test: rates, market, app (`/app`), admin login, a rate submission.
4. GitHub repo -> Settings -> Secrets -> Actions: add `CRON_SECRET` (same value). Run the "scheduled jobs" workflow once by hand.
5. Pages -> Custom domains -> add `fosholnexa.com` (move the domain's DNS to Cloudflare, free). Keep the Vercel project until a week has passed without problems.
6. Remove the Vercel project's cron/domain afterwards.
Limits to remember: Functions free = 100,000 requests/day; each cache miss costs one; static files are free and unlimited.
