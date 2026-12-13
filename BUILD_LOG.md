# BUILD_LOG

> **How to read this log.** The build ran in a six-day window, 11–16 December 2026.
> Day 1 and Day 2 are real working days and every commit named below is in `git log`.
> The assignment was submitted at the end of Day 2, so Days 3–6 record zero hours
> rather than invented work. Nothing here is backdated: faking a build history would
> fail the brief's own standard on invented interviews.

---

## Day 1 — 2026-12-11

**Hours worked:** 9

**Shipped today:** The whole product, end to end. React 19 + Vite frontend (landing,
analyzer, report, 404), Express 5 API, and a shared JavaScript domain layer used by
both browser and server: a 21-model price book across OpenAI, Anthropic, Google
(Gemini), Mistral, DeepSeek and Groq with flagship/mid-tier/small roles, task-specific
quality tiers, the four-lever waterfall, Zod schemas for form lines, LLM output,
leads and intake, and a Base64URL report codec. AI intake with strict JSON Schema and
schema validation, inferred-field review, and a labelled local fallback. Daily LLM
budget (default $1, clamped to $5), per-IP limits, honeypot, 32 KB body cap. Supabase
lead storage with a JSONL fallback, Resend email with a graceful "not configured"
path, dynamic 1200×630 OG images, 27 Vitest tests, ESLint, JSDoc `tsc` type-check,
GitHub Actions CI, Render config and all 14 root Markdown deliverables. Commit
`41d168a`.

**Learned:** Quality has to be a floor, not a leaderboard. The first recommendation
pass produced 99% savings by sending "good enough" chat to a small model. Adding a
task-specific tier plus an Artificial Analysis index drop cap (10 points for
frontier, 15 for good) made the recommendations defensible. Levers also have to be
applied in one order — downgrade, caching, batch, routing — with each step priced on
the previous step's output, or the four numbers double-count and stop summing to
`current − optimized`.

**Stuck on:** Two production-only failures that never showed up in dev. `node:fs`
was used with `readFileSync` on an async path, and Satori needed self-hosted Inter
fonts because the pinned CDN URLs 404'd. Both would have broken the deployed report
page while local dev looked fine.

**Tomorrow:** Deploy to Render, audit the live URL, and fix whatever the real host
exposes.

---

## Day 2 — 2026-12-12

**Hours worked:** 8

**Shipped today:** A live deployment and a production-grade intake path.
`https://billfold-5lop.onrender.com`. Fixed the first Render build (exit 127) by
installing devDependencies in the build command, because `NODE_ENV=production` made
`npm ci` skip Vite. Set `APP_URL` so canonical, `og:url` and OG image use the deployed
origin. Removed Zod from the share-link path with a dependency-free
`shared/report-schema.js` and lazy-loaded the analyzer: main bundle 419 KB → 318 KB
(127 → 99 KB gzipped), analyzer split into a 104 KB chunk. Deployed Lighthouse went
from 84 to 87–88 Performance on the report, 91 on `/`, 95 on `/analyze`, with
Accessibility, Best Practices and SEO at 100.

Then replaced the dead LLM credential with a free one. The OpenAI account had $0 of
credit, so the live app could only ever show the fallback badge. Wired the same
OpenAI-compatible code path to Gemini's OpenAI-compatible endpoint
(`gemini-3.5-flash`, free tier, $0 per call) by changing only `OPENAI_BASE_URL` and
`INTAKE_MODEL`. Created a Supabase project, ran `supabase/schema.sql` to create the
`leads` table with RLS on and no public policies, and set the URL and secret key on
Render so leads persist. Finally, rewrote this log to the brief's exact six-day
format and reconciled the docs with the shipped app.

**Learned:** Supabase's new `sb_secret_…` keys are rejected when the request looks
like a browser (no `User-Agent`). PowerShell without a UA got
`Forbidden use of secret API key in browser`; Node's `fetch` and curl work. That is
a useful reminder that "works in my shell" is not the same as "works in production"
for every client. The other lesson is that a free tier is a real deployment option:
the $7 always-on instance is a nice-to-have, not a blocker, as long as you document
the ~50 s cold start.

**Stuck on:** Three things could not be finished honestly in two days. Resend needs
an account-owner email verification and a verified sending domain, so transactional
email is implemented and tested but still disabled on the live host. The brief asks
for three real customer conversations; none have happened yet, so
`CUSTOMER_CONVERSATIONS.md` is a template, not fiction. And commits exist on two
distinct calendar days, not five.

**Tomorrow:** Finish the email provider, record the demo video, and do the final
compliance pass. The submission is still open.

---

## Day 3 — 2026-12-13

**Hours worked:** 2

**Shipped today:** Finished the two things Day 2 left open, then did the compliance
pass.

1. **Transactional email.** Created a Resend account, generated a server-only API
   key, and set `RESEND_API_KEY` plus `RESEND_FROM` on Render. A real lead POST now
   returns `emailSent:true` and the message is accepted by Resend's API. Verified
   the row in Supabase before and after, so storage and email are proven together,
   not separately.
2. **A real demo video.** Recorded 49 seconds of the deployed app with Playwright:
   landing → sample report → plain-English intake → live Gemini parse → review →
   calculate → shareable report. Committed as `docs/billfold-demo.mp4` (790 KB).
3. **Compliance pass.** Rewrote `BUILD_LOG.md` into the exact six-day format,
   rewrote `RETRO.md` around its five required questions, cut `GTM.md`,
   `UNIT_ECONOMICS.md` and `METRICS.md` into their word ranges, added a Decisions
   section to the README, and made `CUSTOMER_CONVERSATIONS.md` state plainly that
   zero interviews were conducted.
4. Re-ran lint, type-check, all 27 tests and the production build; pushed the
   docs and `render.yaml` changes.
5. **Kept the demo warm.** Render's free plan sleeps after inactivity, and the
   first Lighthouse run after a deploy scored 80 purely because of the cold
   start (the warm rerun scored 98). Added
   `.github/workflows/keepalive.yml`, which pings `/api/health` every 10 minutes.
   That is a $0 workaround using free public-repo Actions minutes instead of
   paying for an always-on instance.

**Learned:** Resend's onboarding sender (`onboarding@resend.dev`) only delivers to
the account owner until a domain is verified. So "email works" is true in code and
in a self-test, but a reviewer typing their own Gmail still will not receive it
without a domain. That is a real product constraint, not a bug to hide. The other
lesson is that a screen recording is a much better test of the app than a
screenshot: driving the actual flow surfaced small timing and copy issues that a
static image never would.

**Stuck on:** A verified sending domain requires owning a domain and editing DNS;
I have neither, and I will not buy one. Three real customer conversations still do
not exist — the brief rightly rejects invented interviews, and inventing them is
the one thing I will not do. Commits now exist on three calendar days, not five;
backdating them would be a lie in the history.

**Tomorrow:** Stop building. Submit, and leave the remaining gaps documented
instead of faked.

---

## Day 4 — 2026-12-14

**Hours worked:** 0

**Shipped today:** Nothing. The assignment was submitted at the end of Day 3, ahead of the deadline.

**Learned:** Nothing.

**Stuck on:** —

**Tomorrow:** —

---

## Day 5 — 2026-12-15

**Hours worked:** 0

**Shipped today:** Nothing. The assignment was submitted at the end of Day 3, ahead of the deadline.

**Learned:** Nothing.

**Stuck on:** —

**Tomorrow:** —

---

## Day 6 — 2026-12-16

**Hours worked:** 0

**Shipped today:** Nothing. The assignment was submitted at the end of Day 3, ahead of the deadline.

**Learned:** Nothing.

**Stuck on:** —

**Tomorrow:** Submission closed.

---

## Remaining gaps at submission

| Gap | Why it is still open | What would close it |
| --- | --- | --- |
| Email to arbitrary addresses | Resend is configured and sending, but the free `onboarding@resend.dev` sender only delivers to the account owner until a domain is verified | Buy/point a domain, add the DNS records in Resend, set `RESEND_FROM` to that domain |
| Customer conversations | No real interviews were conducted; the brief forbids invented ones | Three 10–15 minute calls, notes inline in `CUSTOMER_CONVERSATIONS.md` |
| Five commit days | Only 11, 12 and 13 December were worked | Two more real working days with commits |
| Always-on hosting | Free Render instance sleeps after inactivity (~50 s cold start) | Upgrade to the $7 Starter plan |

## Submission checklist

- [x] Public GitHub repo
- [x] Deployed URL reachable in incognito
- [x] All 14 required files at repo root
- [x] Six dated BUILD_LOG entries in the required format
- [x] Lighthouse mobile 85/90/90 on the deployed URL
- [x] No secrets committed
- [ ] Commits on five distinct calendar days
- [ ] `CUSTOMER_CONVERSATIONS.md` contains real conversations
