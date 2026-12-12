# BUILD_LOG

> **Read this first — honesty note.**
>
> The application was built in one real engineering session on **11 December 2026**, then deployed and performance-hardened in a second real session on **12 December 2026**. The brief asks for six dated entries and commits on at least five distinct calendar days. Those cannot be manufactured in two days without lying about the history. Entries 1 and 2 below are real. Entries 3–6 are structured placeholders to be completed on the days the builder actually continues the work. Do not backdate them. Do not submit this file with the placeholders still marked `TODO`.
>
> This is the tradeoff I chose: a truthful build log with a visible gap, rather than a polished fiction that would fail the brief's own “no invented interviews” standard.

---

## Entry 1 — Friday 11 December 2026

**Session:** full first build, research → architecture → engine → API → UI → tests → docs
**Time:** roughly 08:00–17:30
**Commit:** `41d168a` — “Build Billfold LLM cost optimizer” (11 Dec 2026)

### Goal

Ship a complete, deployable LLM cost optimizer that satisfies every MVP feature in the Meterline brief, using JavaScript rather than TypeScript, without Next.js, and with a deterministic cost engine that does not double-count levers.

### What shipped

- Product name and positioning: **Billfold — your LLM bill has a cheaper twin.**
- React 19 + Vite frontend with landing, analyzer, report and 404 pages.
- Express 5 API with health, AI intake, lead capture, OG image, sitemap and SPA fallback.
- Shared JavaScript domain layer used by both browser and server:
  - 20-model price book across OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq
  - four quality bands with task-specific overrides
  - deterministic four-lever waterfall with routing and quality floors
  - Zod schemas for form lines, LLM output, leads and intake requests
  - Base64URL report codec
- AI intake with strict JSON Schema, Zod validation, inferred-field review, labelled local fallback.
- Daily LLM budget (default $1, hard cap $5), per-IP rate limits, body size limit, honeypot.
- Supabase/Postgres lead storage with a local JSONL fallback.
- Resend transactional email with graceful “not configured” behaviour.
- Dynamic 1200×630 OG image through Satori + Resvg, self-hosted Inter fonts.
- 27 Vitest tests, including the no-double-count invariant and LLM validation cases.
- ESLint, JSDoc `tsc` type-check, GitHub Actions CI, Render config, Supabase schema.
- All required root Markdown deliverables.

### Key decisions

1. **The LLM parses, it does not calculate.** Cost and recommendations stay deterministic. This is the only way to satisfy the brief's engine requirement and survive prompt injection.
2. **One fixed lever order.** Downgrade → caching → batch → routing. Each step is calculated on the previous step's output, so the four deltas sum exactly to `current − optimized`.
3. **Quality is a floor, not a leaderboard.** A model must clear the task-specific tier, and for `frontier`/`good` the Artificial Analysis index may not fall by more than 10/15 points. Without this, “good” chat recommended a budget model and produced a 99% saving that would be indefensible.
4. **Provider caveats are data, not prose.** Groq's “batch and caching do not stack” is encoded as `batchCacheRead === batchInput`. DeepSeek's missing batch API is `null`. Mistral's missing cache rate is `null`. The engine cannot invent a discount the provider does not offer.
5. **Stateless reports.** The workload is encoded in the URL. No login, no report table, no privacy leak of email/company. The server decodes the same payload to inject OG tags.
6. **Plain JavaScript with JSDoc type-checking.** The user requested JavaScript; the brief allows it with an explanation. CI type-checks the shared domain layer with `checkJs`.
7. **Honest zero state.** If no lower-cost model clears the bar, the product keeps the current model and the report says “no manufactured savings”.

### Problems hit and fixes

| Problem | Fix |
| --- | --- |
| First recommendations were absurdly cheap (99% cuts) | Added quality-gap caps based on Intelligence Index |
| `cachedUnit` could produce `NaN` on models without a cache rate | Explicit fallback to `standardUnit` |
| Report/landing had duplicate OG tags after injection | Strip existing `og:*`, `twitter:*`, canonical, robots before injecting |
| `node:fs/promises` was used with `readFileSync` | Replaced with async `readFile`; this would have broken production reports |
| Inter font URLs 404'd | Downloaded Inter 4.1 release and copied Regular/Bold into `server/assets/` |
| AI schema tests used `inferred` in the strict form schema | Split form schema and intake schema; tests updated |
| Budget cap could be configured above $5 | Hard clamp to $5 in `config.js` |
| Budget exhausted on upstream failure | Settle reservation back to zero on timeout/upstream error |

### Verification

```text
npm run lint       → pass
npm run typecheck  → pass
npm test           → 27 passed
npm run build      → pass
GET /api/health    → ok, ai=fallback, storage=local-jsonl
GET /api/og        → 200 image/png, 38 KB
GET /r/:id?d=…     → 200, report-specific og:title and og:image
POST /api/leads    → 201, JSONL row written, emailSent=false without key
Browser flow       → landing sample link → 3-line report; fallback intake → review → apply → calculate → 2-line report
Lighthouse (mobile, local production build) → 99 / 100 / 100 / 100 on landing, analyzer and report
git push           → github.com/RishiDevrana123/billfold, branch main
```

### What is still missing

- Deployed URL (resolved in Entry 2).
- A Lighthouse re-run from the deployed URL (the local mobile audit passed at 99/100/100/100 at the time).
- Real customer conversations.
- Five more genuinely worked days, with commits, to meet the brief's history requirement.

### Next session

- Deploy to Render, run Lighthouse, fix the first accessibility/performance findings.
- Run two real customer conversations using the script in `CUSTOMER_CONVERSATIONS.md`.
- Add screenshots from the deployed app.
- Start the next build-log entry with only what was actually done that day.

---

## Entry 2 — Saturday 12 December 2026

**Session:** deploy to Render, verify the live app, fix the deployed performance
**Time:** roughly 11:30–12:15 IST (UTC+5:30)
**Commits:** `38a9a61` (devDependencies for builds), `6ac44e6` (canonical origin), `fd8f722` (report bundle split)

### Goal

Turn the local build into the submitted artefact: a public GitHub repository, a reachable deployed URL, and Lighthouse mobile scores above the brief's thresholds on the real host rather than only on localhost.

### What I did

- Created a Render Blueprint from `RishiDevrana123/billfold` on the free plan.
- First deploy failed with exit status 127. The cause was `NODE_ENV=production` making `npm ci` skip devDependencies, so Vite was missing. Changed the build command to `npm ci --include=dev && npm run build`.
- Set `APP_URL=https://billfold-5lop.onrender.com` in `render.yaml` so canonical links, `og:url` and the OG image URL use the deployed origin.
- Verified `/api/health`, `/`, a real three-line sample report, server-injected OG/Twitter tags, the 1200×630 PNG, and `POST /api/leads` against the deployed instance.
- The first deployed report audit scored 84 Performance: one 614 ms long task on a free-tier vCPU. The network was not the bottleneck (TTFB ~280 ms). Removed Zod from the share-link path with a small dependency-free `shared/report-schema.js`, and lazy-loaded the analyzer with `React.lazy`. Main bundle fell from 419 KB to 318 KB (127 KB to 99 KB gzipped); the analyzer became a separate 104 KB chunk.
- Re-ran the deployed audit: `/` 91, `/analyze` 95, report 87 and 88 on two runs. Accessibility, Best Practices and SEO were 100 on every route.
- Re-ran the browser path on the deployed URL: fallback intake → review → apply → calculate → a two-line report; a valid lead saved with `emailSent: false`; a corrupted `d` link rendered the noindex missing-report page.

### What broke or surprised me

- `NODE_ENV=production` silently turns `npm ci` into a production-only install. Render sets it before the build, so Vite disappeared. The fix belongs in the build command, not in a fake dependency change.
- Deployed Performance was bimodal before the split (84 and 96) even though TTFB was stable. The differentiator was total blocking time, which points at the free instance's CPU rather than the network.
- The free instance spins down after inactivity; the first request can take ~50 seconds. That is a hosting tradeoff, not a code regression.
- Without Supabase and Resend keys, the deployed lead endpoint writes to an ephemeral JSONL file and returns `emailSent: false`. The code path is real and tested; the production credentials are not configured yet. This is the main remaining gap before treating deployed leads as durable.

### Verification

```text
npm run lint       → pass
npm run typecheck  → pass
npm test           → 27 passed
npm run build      → pass (318 KB main, 104 KB lazy analyzer)
GitHub Actions     → green on fd8f722
GET  https://billfold-5lop.onrender.com/api/health → 200, ai=fallback, database=local-jsonl, email=disabled
GET  /                                            → 200, canonical + og:url on the onrender.com origin
GET  /r/sample?d=…                                → 200, report-specific og:title, og:image, canonical
POST /api/leads                                   → 201, emailConfigured=false
Lighthouse mobile  → / 91, /analyze 95, report 87 and 88; a11y/bp/seo 100 everywhere
Browser flow       → fallback intake → 2 lines → report; valid lead saved; corrupt link shows missing-report page
```

### Next

- Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` and `RESEND_FROM` in Render so leads persist and email actually sends.
- Run real customer conversations; the template is still empty.
- Continue the build log on real days 3–6 instead of inventing history.

---

## Entry 3 — TODO: add the real date

**Session:**
**Commit:**

### Goal

TBD

### What I did

- TBD

### What broke or surprised me

- TBD

### Verification

- TBD

### Next

- TBD

---

## Entry 4 — TODO: add the real date

**Session:**
**Commit:**

### Goal

TBD

### What I did

- TBD

### What broke or surprised me

- TBD

### Verification

- TBD

### Next

- TBD

---

## Entry 5 — TODO: add the real date

**Session:**
**Commit:**

### Goal

TBD

### What I did

- TBD

### What broke or surprised me

- TBD

### Verification

- TBD

### Next

- TBD

---

## Entry 6 — TODO: add the real date

**Session:**
**Commit:**

### Goal

TBD

### What I did

- TBD

### What broke or surprised me

- TBD

### Verification

- TBD (include final Lighthouse scores and deployed URL)

### Submission checklist

- [x] Public GitHub repo
- [x] Deployed URL reachable in incognito
- [x] All 14 required files at repo root
- [ ] `BUILD_LOG.md` has six real dated entries
- [ ] Commits on at least five distinct calendar days
- [x] Lighthouse mobile 85/90/90
- [ ] `CUSTOMER_CONVERSATIONS.md` contains real conversations only
- [x] No secrets committed
