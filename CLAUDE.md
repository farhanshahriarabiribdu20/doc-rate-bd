# doc-rate-bd (fosholnexa.com) — rules for any change

## Vercel Blob free plan: never exceed 2,000 "advanced" operations a month (owner's standing rule, for the whole year)

Advanced operations = `put`, `list`, `copy` (reads via `get` are "simple", 10K/month; `del` is free). When the limit was
passed (25 Nov 2026) the store was blocked and the site could not read its own data. So for EVERY change:

1. Count the writes a feature causes per use and per month before building it. Prefer 0–1 writes per action.
2. Never call `list()` on a public/visitor request path or on every admin action. Keep an index/rolling blob and read it with `get`.
3. Do not write per keystroke / per visit. Batch in memory, write once per burst, skip the write when nothing changed.
4. Visitor-triggered writes must go through `api/_budget.js`: `await allow(kind)` before the write (daily cap + monthly stop line,
   returns the Bengali "not today" message) and `count(kind, n)` for direct `put`/`list` calls (`writeFresh` counts itself).
   Add the new kind to `DAILY_CAPS` and to the labels in `src/components/BlobMeter.jsx`.
5. Admin actions are counted but never blocked. The admin settings tab shows the monthly meter (estimate).
6. Reads that fail must not look like "empty" (see `api/_fresh.js`): never write back after a failed read.
7. Add edge cache (`s-maxage`) to public GETs; every cache miss that touches Blob costs a read.

Current monthly budget (approx.): publish ~300, undo copy ~60, day archive ~90, backup ~60, stats ~120, votes ~240, visitor writes capped
(`DAILY_CAPS`), visitor writes stop at `STOP_VISITORS_AT` (1,500 total).

## Data store switch (Supabase)
All small JSON documents go through `api/_store.js` (`getDoc/putDoc/listDocs/readDocs/delDocs`), never straight to `@vercel/blob`.
`STORE=supabase` (+ `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`) puts them in the Supabase table `docs` (`supabase/setup.sql`); otherwise Vercel Blob.
Pictures (market/gallery) go through `putImage/delImages` in the same file: Supabase Storage bucket `images` when `STORE=supabase` (made on first upload), otherwise Vercel Blob (counted automatically). Old Blob picture addresses keep working. `count` does nothing in Supabase mode.
Admin settings -> "ডেটা স্টোর": full backup download (`site-history?export=1`), Blob->Supabase copy (`?migrate=1`), status (`?store=1`).
Supabase free projects pause after 7 days without requests; the daily backup cron (`site-history?cron=1`) keeps it awake.

## Other constraints
- Vercel Hobby: max 12 serverless functions (extend existing ones with query params).
- Most visitors use phones: keep mobile layout first; desktop must stay unchanged unless asked.
- Marketplace needs no login and ads auto-publish; admin can only delete/ban/verify/edit.

## Ready-market trend analysis
`GET /api/rate-trend?kind=ready` (edge cached) returns daily averages from `trend/ready.json` merged over the built-in sheet history `api/_readySeed.js`. The doc is written only when a ready day is archived (`saveRateDay(..., 'ready')`, already budgeted as `archive`), so it adds no new writes. Today's point is added in the browser from the live ready rates.

## Books (admin -> "📚 বই")
`api/gallery.js?books=1` (no new function: Hobby limit is 12). Doc `books.json` (one write per admin change, none for visitors; public GET edge cached). Cover goes through `putImage`. PDFs are uploaded by the browser straight to the Supabase Storage bucket `books` with a one-time signed URL (`signBookUpload` in `api/_store.js`, files up to 50 MB; a Vercel function only takes 4.5 MB). Only works with `STORE=supabase`; otherwise the admin pastes a PDF link. Visitors download after the follow pop-up (`FollowGateModal`).

## Contributor panel (visitors who give rates)
`ContributorPanel.jsx` opens from `ReportBanner`. "আমার অবস্থান" is per browser (`src/utils/contributor.js`, localStorage `fn_contrib`: total, streak, badges). "সেরা রেটদাতা" reads `GET /api/rate-submissions?top=1` (edge cached 300 s, built from the existing 3-day `recent.json`, no new writes; only the first name the visitor typed, never phone/IP). POST returns `who` (ip hash) so the visitor's own row is highlighted.

## Book download counter
`POST /api/gallery?books=1&dl=<bookId>` (public, no admin) adds 1 to `book-downloads.json` (`{counts:{id:n}}`), budget kind `bookdl` (`DAILY_CAPS` 40; over the cap the download still works, it just is not counted). The browser sends it once per device and book (`fn_bookdl_<id>` in localStorage). The public GET (edge cached) returns `downloads` for each book; `BooksSection` shows "N জন ডাউনলোড করেছেন".

## User rates panel (top of the DOC and ready tabs)
`UserRatesPanel.jsx` sits right under `ReportBanner`: today's rates visitors sent, newest first. It merges `GET /api/rate-submissions?feed=1` (today's DOC/ready submissions, edge cached 45 s, newest 40, first name only, never phone/note/IP) and the district reports (`/api/feedback?reports=1`). No new writes. It reloads every 90 s and right after this browser sends a rate (`fn-reports-changed`).

## "নতুন" tab blink
`src/utils/newTabs.js` (`useNewTabs`): a tab shows a red "নতুন" badge (no blinking, owner's choice) when it has something newer than this browser last opened it (localStorage `fn_seen_tabs`; first-time visitors: items from the last 24 h). doc/ready = newest gallery picture, books = newest book (existing GET), market = `GET /api/market?latest=1` (edge cached 120 s). Reads only, no writes. The YouTube banner on Home was removed (owner, 30 Nov 2026); the navbar YouTube button stays.

## "কতজন দেখেছেন" on the DOC / ready rate pictures
`GallerySection` (kind doc/ready) sends `POST /api/live-visitors {action:'view', kind}` once per device, kind and Dhaka day (localStorage `fn_viewed_<kind>`), then reads `GET /api/live-visitors?views=1` (edge cached 60 s): `{today:{doc,ready}, total:{doc,ready}}` from doc `views.json`. Supabase: written per view (free). Blob: batched in memory, written at most every 30 min within budget kind `views` (`DAILY_CAPS` 30).

## "নতুন" on items
`src/components/NewBadge.jsx`: red "নতুন" chip on anything added/updated in the last 2 days (gallery pictures, books, market ads, feed price list via `updatedAt` = the doc's `v` in `GET /api/gallery?feed=1`). New site features: add a line to `src/data/siteUpdates.js` (`{id:'tool:<id>', t, text}`) → the Home tab badge and the tool chips show "নতুন". Feed price updates also light the DOC tab badge. No writes.

## Rate notifications (Web Push)
`api/gallery.js?push=1` (no new function) + helper `api/_push.js` + `public/sw.js` (`push` / `notificationclick`) + `src/utils/push.js` + `NotifyBell.jsx`: a bell icon in the navbar's top bar (owner, 30 Nov 2026, replacing the old cards on Home, DOC and ready tabs). It opens a panel to choose DOC/ready, turn on, change or turn off (iPhone and blocked-permission hints there); a green dot = on. The server is asked only when the panel is opened. VAPID keys: env `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` (+`VAPID_SUBJECT`), otherwise with `STORE=supabase` a pair is made once and kept in the closed doc `push-keys.json` (never in public Blob; without Supabase and without env the feature stays hidden). Subscribers: one doc `push-subs.json` (max 3,000; only browsers' own push hosts accepted). Writes: 1 per NEW subscriber / unsubscribe / changed choice (Blob mode: budget kind `push`, `DAILY_CAPS` 15; Supabase: free, no gate); sending writes nothing except one cleanup write when dead subscriptions (404/410) are found. Admin: gallery panel has a "🔔 নোটিফিকেশন পাঠান" checkbox (one notification after the upload, never one per picture), the subscriber count and an "এখনই পাঠান" button. A notification opens `/?tab=doc|ready`.

## WhatsApp share + "আমার জেলা"
Rate pictures (`GallerySection`, cards and lightbox) have a green "হোয়াটসঅ্যাপে পাঠান" button: `src/utils/shareRate.js` shares the picture file through the phone's share sheet (`navigator.share` with files) and falls back to a `wa.me` message with the caption and `https://fosholnexa.com/?tab=doc|ready`. No writes, no counting. The "আমার জেলা" card was removed (owner did not want it); `src/utils/myDistrict.js` stays: it reads the district of the last rate this visitor sent (`fn_report_district`). `UserRatesPanel` lists the visitor's own district first. No writes.

## Disease guide ("রোগ চেনার গাইড", farm tool)
`src/components/tools/DiseaseGuide.jsx` + data/logic in `src/data/diseases.js` (`SYMPTOM_GROUPS`, `DISEASES`, `diagnose`, `isEmergency`). Fully static: no API, no store, no writes, no paid service (owner wants everything free). The farmer ticks symptoms (plus bird type and optional age) and gets up to 5 likely causes ranked by matched weight, each with "what to do now" and prevention. One weak sign alone names nothing; age outside the usual range halves the score and says so. Emergency signs (sudden many deaths, purple comb + gasping/lethargy) show a red "call a vet" box. No drug names or doses on purpose: the page always sends the farmer to a vet. To add a disease: append to `DISEASES` (symptom keys must exist in `SYMPTOM_GROUPS`).

## Automatic notifications for new updates (app + website)
`api/_news.js` + `api/gallery.js?news=1` (no new function). Doc `news.json` `{auto, items[max 20], last{doc,ready,book,feed}}`. `announce({k,title,body,url,immediate,manual})` adds one item and sends one Web Push (`sendToAll`, 4 s budget); it never throws, so publishing is never blocked. Triggers: `api/site-data.js` PUT (DOC/ready rates really changed; a NEW report/ready date goes at once, otherwise at most one per kind per 2 h), new book (`booksHandler` add), changed feed list (3 h gap), and the admin's own announcement (`POST ?news=1 {action:'send'}`, ignores the auto switch). Admin: gallery panel -> `NewsAdminCard.jsx` (auto on/off = `{action:'auto'}`, last items, announcement form). Writes: 1 per announced item (budget kind `news`, admin-side, not gated; Supabase free). Public `GET ?news=1` is edge cached 120 s and returns only title/body/url of already-notified items.
Web Push kinds are now `doc`, `ready`, `news` (`NotifyBell` third chip; old subscriber records without `n:1` also get `news`).
Android: `NewsJob.java` (JobScheduler, ~20 min, persisted, no Google services) reads `?news=1`, shows up to 3 items newer than the last seen (first run only remembers; items older than 12 h skipped), channel "news"; scheduled from `Reminders.schedule` (opt-in = the same "নোটিফিকেশন চালু করুন" button). A tap puts `fnOpen` on the intent; the page asks `FNApp.takeOpen()` (`openFromNote` in `app-src/farm.js`: doc/ready -> rates, book -> books, feed -> feed). Needs APK versionCode 17+ (older APKs only get reminders). Do not shorten the 20 min period or skip the edge cache without checking the free limits.

## Farmer app (`/app`)
An installable web app for farmers, all in Bengali. Source in `app-src/`; `public/app/` is generated by `python3 app-src/build.py` (do not edit it by hand, commit both). Farm accounts stay in the browser (localStorage `fn_app_v1`). Layout: the design the owner chose (farm photo home, tiles, gradient headers, list cards, bottom bar). **Website features are rebuilt as the app's own screens in that layout; website pages are not opened inside the app.**
Files: `app.js` (home, batch accounts, reminders, guide), `net.js` (public API reads), `rates.js` (DOC and ready rates, rate pictures (switched off) with the follow step before download, key `fn_follow_ok` as on the website; district rates, send a rate, top givers, feed prices), `market.js` (buy/sell ads, post, my ads), `more.js` (disease help, books, contact/feedback), `farm.js` (batch analysis and charts, dues ledger, vaccine reminders, report picture, backup file, large text; uses `src/utils/farmCalc.js` vaccine and growth tables, so rerun `build.py` when they change; the vaccine schedule is not vet-checked and the screen says so).
The rate screen follows the website's DOC and ready tabs, in the app's layout: DOC = rate boxes (categories, zone, search, sort, grades, favourites `fn_favs` as on the website) or a table of three listed days; ready = trade-zone boxes (`ZONE_GROUPS`), mokam boxes or a one-item list, national averages and the 7-day trend (`GET /api/rate-trend?kind=ready`); both have a date picker (live list from `site-data`, earlier days from `GET /api/rate-days?date=`, ready with `&kind=ready`). Today's lists apply the website's own rules: `build.py` inlines `src/data/zones.js`, `src/data/grades.js`, `src/utils/userRates.js` and `src/utils/bnText.js` as `SITE` (keep these free of other imports; rerun `build.py` when they change), DOC rows are limited to the report date, and visitor rates from `GET /api/rate-submissions?live=1` are laid over the admin sheet and marked (kept in `fn_app_live` for the same Dhaka day only; a warning shows when they cannot be fetched). `fnResume()` re-reads the open rate screen when the app comes back (also called by the Android `onResume`), and `autoRefresh()` keeps the open screen current: the list every minute, visitor and district rates every 2 minutes, only while the app is in front, and failed reads are retried (15 s, doubling to 2 min). Automatic reads always go through the CDN copy (`site-data` `s-maxage=60`), so Supabase is read about once a minute at most per edge region; do not make them skip the cache or shorten `EVERY` without checking the free limits. The live list shows its own date and fetch time; a button that skips the CDN copy (at most once a minute) appears only when the list is not today's. Do not load Hind Siliguri weight 500 in the app: that weight draws the Bengali digit ১ without its loop. Website extras not in the app: rate votes, company comparison chart, weekly summary, booking pop-up. `SHOW_RATE_PICTURES` at the top of `app-src/rates.js` is `false` like the website's (no picture cards, no view counting); `true` brings them back. Ads have three layouts the visitor picks (`fn_app_sell_layout`). A floating WhatsApp group button and feedback button (existing `POST /api/feedback`, text prefixed `[অ্যাপ থেকে]`) sit on every screen.
Stored accounts are never dropped silently: `boot()` repairs bad dates, and anything it changes or cannot read is first copied to `fn_app_v1_kept*` (the owner wants no notice about repairs; settings shows the copy only if the data could not be read at all); if that copy fails, `save()` refuses to write. Check every new input with `isDate`/`num(max)` so it cannot save something `valid()` later rejects.
Saved data: money entries are `expense|sale|payment|receive` with optional `who`, `due`, `kg`. Old saved data must always pass `valid()`, otherwise a farmer's accounts would be treated as empty.
Android only (APK project is outside the repo): the page calls `FNApp.setReminders/notifState/enableNotif/testNotif/shareImage`. They use only the website's existing APIs: `gallery` (+`?feed=1`, `?books=1`), `site-data`, `rate-days`, `rate-trend`, `feedback` (+`?reports=1`), `rate-submissions` (+`?live=1`), `market`, `live-visitors` views. No new functions; the only extra write is the app-usage signal (see "App usage count"). The Android `MainActivity` sets `window.fnAway` in `onStop`/`onResume` so a hidden app stops signalling. Same localStorage keys as the website for district, rate record, my ads, ratings, book download and view counting. When a public API's fields or limits change, check these files.
`build.py` copies districts, zones and `src/data/diseases.js` into the app, so rerun it when those change.
Tools: `npm run build` also builds `dist/app/tools.html` (`app-src/vite.tools.config.js`, source `app-src/tools/`) from the website's own tool components (every entry of `TOOLS` in `FarmTools.jsx` plus the profit calculator), styled like the app by `tools.css`. A new tool needs nothing extra (icon optional, `ICONS` in `main.jsx`); the Android APK carries a copy, so it needs a new APK.
Its service worker (scope `/app`) keeps the last 30 pictures in the `fnapp-pics` cache; `public/sw.js` must not delete `fnapp-*` caches. The guide text is a draft, not checked by a vet.

## App download on the website
`src/components/AppDownload.jsx` is the first thing on the Home tab (owner, 30 Nov 2026). It links to the static file `public/download/FosholNexa-1.0.apk` (headers in `vercel.json`, skipped by `public/sw.js`; no function, no store). After building a new APK, copy it over that file (higher versionCode, same signing key) in the same PR, otherwise the website keeps giving the old one. Also raise `APK_VERSION` (= versionCode) and rewrite `APK_NEWS` in `AppDownload.jsx` in that PR: the banner then blinks "🔴 নতুন আপডেট" (and its install steps open) until a browser taps download (`fn_apk_seen`); the URL carries `?v=<version>` so browsers do not reuse the old file. When delivering a new APK, always give the owner the install steps (install over the old app, do not uninstall, back up first). Never commit the signing key or its password.

## App usage count (admin -> "📊 পরিসংখ্যান", top card)
The app (`appPing` in `app-src/net.js` and `app-src/tools/main.jsx`) sends `POST /api/live-visitors {action:'app', id, src:'apk'|'web'}` every 2 minutes while in front; `id` is a random per-device number (`fn_app_uid`), no name/phone/IP stored. `STORE=supabase`: one row per device `appuse/<id>.json` (overwritten; removed after 60 quiet days), left out of `exportAll` / backups. Without Supabase it is memory only; never written to Blob. Admin reads `GET ?app=1` (`AppUsageCard.jsx`, every 30 s while open): active in the last 5 min, today, 7 and 30 days. APKs before versionCode 16 do not ping.

## DOC / ready tab layout flags
`src/App.jsx`: `DOC_IMAGE_ONLY` and `READY_IMAGE_ONLY` are both `false` (owner asked for the rate boxes/cards back, 30 Nov 2026): the tabs show the rate cards, table, charts and date picker together with the admin pictures. Set a flag to `true` to go back to "pictures only" for that tab.

`SHOW_RATE_PICTURES` (also in `src/App.jsx`) is `false` (owner, 30 Nov 2026): the admin rate pictures are not shown on the DOC and ready tabs, so the WhatsApp share button, the "কতজন দেখেছেন" counter and the picture-based "নতুন" tab badge are not visible on the site either. The admin upload, `GET /api/gallery`, the notification sender and the Android app are untouched. Set it to `true` to show the pictures again.

## Master search matching
`MasterSearch.jsx`: a query matches whole-word starts first (`hitStart`, e.g. "ka" finds Kazi, not "Sarkar"); only if nothing starts with it does it fall back to substring matching. Ready-market officer names are searched only when every word has 3+ letters, so short queries no longer hit officer names.

## Ready tab: zone boxes
`ReadyMarketSection.jsx` has a third view "জোন" (phones start with it; desktop still starts with the table): one box per trade zone (`ZONE_GROUPS` in `src/data/zones.js`: Central, East, South, North) with the zone average (grill, sonali, color, brown egg) and each hub's rates inside. A hub is placed by `zoneIdFromName(regionEn)` ("Gazipur (Hub 2)" -> Gazipur; Natore -> North); anything else goes to "অন্যান্য". Display only, no API, no writes.

## Install banner removed
The bottom "ফোনে অ্যাপ হিসেবে রাখুন" install banner (`InstallPrompt.jsx`) was removed on 1 Dec 2026 (owner: the app link is already shown elsewhere at the top). Do not add it back.
