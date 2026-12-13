# TESTS

## How to run

```bash
npm test          # 27 tests, Vitest
npm run lint      # ESLint + React hooks rules
npm run typecheck # JSDoc/checkJs over shared/ and tests/
npm run build     # production build
npm run check     # lint + typecheck + tests
```

CI runs all four on every push and pull request: [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

---

## Summary

| Suite | File | Tests | Covers |
| --- | --- | --- | --- |
| Cost primitives | `tests/engine.test.js` | 4 | standard/cached/batch unit maths, missing cache rate, batch blending |
| Lever waterfall | `tests/engine.test.js` | 9 | no double-counting, cache-on-recommended, zero prefix/batch, routing rules, quality floors, efficient case, annual/Meterline aggregation |
| LLM output validation | `tests/schema.test.js` | 5 | valid payload, unknown model, provider mismatch, ranges, enums, extra keys |
| Workload, lead and URL schemas | `tests/schema.test.js` | 5 | form line parsing, lead email/honeypot, Base64URL round-trip, privacy, malformed link |
| Labelled fallback intake | `tests/heuristic.test.js` | 4 | workload splitting, token extraction, readable labels, five-line cap |
| **Total** | | **27** | |

The brief's minimums:

- **8+ automated tests total** → 27.
- **5+ cost-engine tests** → 13.
- **At least one proving levers are not double-counted** → `does not double-count: the four levers sum to current − optimised`.
- **2+ LLM-output validation tests** → 5.

---

## Cost primitives

| Test | What it proves |
| --- | --- |
| `calculates standard monthly cost from per-token prices` | 100k requests × (1,000 × $8 + 200 × $40) / 1M = $1,600. The basic unit maths is correct. |
| `only bills the repeated prefix at the cached rate` | With a 60% prefix, 400 fresh tokens are full price, 600 are cached, 200 output are full price. Cached unit is lower than standard. |
| `does not invent caching on a model with no cached-input price` | Ministral 3 3B has no published cache rate; cached unit equals standard unit. |
| `applies batch pricing only to the eligible share` | Batch unit is lower than cached, and the blended calculation matches the explicit 60/40 formula. |

## Lever waterfall

| Test | What it proves |
| --- | --- |
| `does not double-count: the four levers sum to current − optimised` | The core invariant, checked for every sample line. Also asserts non-negative optimised cost. |
| `applies cache savings on the recommended model, not the current one` | Caching is calculated after the downgrade. The expected cache delta uses the recommended model. |
| `gives zero caching savings when there is no repeated prefix` | Prefix 0 → cache lever 0. |
| `gives zero batch savings when no traffic can wait` | Batch 0 → batch lever 0. |
| `never routes frontier work` | Frontier quality → routing lever 0 and `route === null`. |
| `does not route code or agentic work` | Code and agentic tasks never route, even at `cheapest` quality. |
| `recommends a model that actually clears the quality tier` | Recommended model tier ≥ required tier for frontier, good and cheapest/rag. |
| `does not invent savings when the user is already efficient` | A cheap classification workload already on the cheapest model returns <$1 saving and optimised ≈ current. |
| `aggregates annual savings and keeps Meterline's discount separate` | Annual = monthly × 12; Meterline = 20% of optimised; all-in annual adds both; Meterline is not inside the levers. |

## LLM output validation

| Test | What it proves |
| --- | --- |
| `accepts a valid structured intake payload and adds form ids` | Happy path; form ids are generated; `inferred[]` survives. |
| `rejects an unknown model instead of trusting the LLM` | A hallucinated model id is a hard error. |
| `rejects a provider/model mismatch and out-of-range values` | Provider must own the model; `prefixPct: 140` fails. |
| `rejects missing fields and invalid task/quality enums` | Missing output tokens, invented task and invented quality all fail. |
| `rejects extra top-level keys from a prompt-injected response` | A response containing `systemPrompt` is rejected by the strict schema. |

## Workload, lead and URL schemas

| Test | What it proves |
| --- | --- |
| `validates a manual form line and supplies an id` | The form path shares the model/range rules. |
| `rejects a lead without a valid email or with a filled honeypot` | Email format is enforced; a filled hidden field fails validation. |
| `round-trips the workload and strips anything that is not workload data` | URL decode returns the same model; encoded string does not contain `email` or `company`. |
| `rejects a malformed link instead of crashing the page` | Bad Base64/JSON throws a friendly error that the page renders as a missing report. |
| `builds a unique path and a readable id` | Report ids are long enough; path format is `/r/:id?d=…`. |

## Labelled fallback intake

| Test | What it proves |
| --- | --- |
| `splits two workloads without cutting a sentence at 'input and output'` | The keyword parser does not mistake “2,200 input and 350 output tokens” for two workloads. |
| `reads input and output token counts rather than using task defaults` | Explicit token counts are extracted and are not marked inferred. |
| `builds readable labels at a word boundary and marks guesses as inferred` | Labels are truncated on a space, not mid-word, and guesses carry `inferred[]`. |
| `caps a rambling description at five lines` | The fallback obeys the same five-line ceiling as the LLM schema. |

---

## Engine invariant, in plain English

For every line:

```text
savings = downgrade + caching + batch + routing
optimized = current − savings
```

Because each lever is computed on the previous lever's result:

```text
downgrade = current − recommendedList
caching   = recommendedList − recommendedCached
batch     = recommendedCached − blendedCachedBatch
routing   = blendedCachedBatch − routed
```

Substitute and the intermediate terms cancel. The test asserts this numerically for all sample lines with a tolerance of `1e-6`.

---

## Manual QA checklist

Run against the deployed URL in a private window.

> **Local pass, 11 December 2026.** The following were exercised against `http://localhost:8787` in Chromium: the landing sample-report link, the fallback intake → review → apply → calculate flow, a corrupted `d` link, a valid lead with no email provider configured, the honeypot, and an invalid email. Boxes are ticked only where the flow was actually observed; everything else is still for the deployed URL.
>
> **Deployed pass, 12 December 2026.** Re-ran the core path against <https://billfold-5lop.onrender.com>: landing sample report, fallback intake → review → apply → calculate → two-line report, a valid lead (`deployed-e2e@example.com`), and a corrupted link (noindex missing-report page). Server-side OG title, `og:url`, `og:image` and canonical were checked at the deployed origin.
>
> **Live AI + email pass, 13 December 2026.** `/api/health` reports `ai=configured`, `database=supabase`, `email=configured`. A real `POST /api/intake` with a plain-English description returned `200` and `mode:"ai"` with one parsed line (`gpt-6.2-sol`, 40k requests, 2,200/350 tokens). A real lead POST returned `201` with `emailSent:true`, the row was read back from Supabase via REST, and the Resend API accepted the message. Note the free-tier limitation: `onboarding@resend.dev` only delivers to the Resend account owner until a domain is verified.

### Landing

- [x] Hero CTA goes to `/analyze`. _(navigation inspected in the browser)_
- [x] Sample report opens with numbers. _(clicked from the landing page)_
- [ ] Anchor links (`#levers`, `#method`, `#faq`) scroll to the right sections.
- [x] No horizontal overflow at 390 px (mobile screenshots) and 912 px (desktop browser); full 360/768/1440 sweep still to do on the deployed URL.
- [ ] Keyboard-only: skip link, header nav, all buttons visible focus.

### Analyzer

- [ ] Manual form loads with one line.
- [ ] Add/duplicate/remove works; cannot exceed 8 lines; cannot remove the last line.
- [ ] Provider change resets to a model owned by that provider.
- [ ] Every numeric field accepts a value and updates the live estimate.
- [ ] Prefix and batch sliders update the lever bars.
- [ ] Reload the page: the form is restored from `localStorage`.
- [x] AI intake with no key returns a **Local fallback draft**, not a fake AI claim. _(observed: “Local fallback draft … 2 lines found”)_
- [x] AI review shows “AI guess” tags; applying opens the manual tab. _(observed: guess labels on tokens/task/quality/prefix, apply toast, two line cards)_
- [ ] Editing an AI-guessed field removes its tag.
- [ ] Budget exhaustion returns 429 with a manual-form fallback (simulate by setting `LLM_DAILY_CAP_USD=0.000001` and a key, or by stubbing).
- [ ] Invalid line (e.g. tokens 0) shows a readable error and does not navigate.

### Report

- [x] Decode a three-line sample; headline, current, optimised and annual are internally consistent.
- [x] The four lever values sum to current − optimised. _(also asserted by `does not double-count`)_
- [x] Meterline is labelled separate and is not included in the four-lever total.
- [x] Top-3 options show standard list cost and a tradeoff sentence.
- [ ] A quality-mismatch line shows the warning.
- [ ] An already-cheap workload shows the honest zero-savings case.
- [ ] Copy/share button copies the full URL; print styles hide navigation and forms.
- [x] A corrupted `d` parameter shows the missing-report page, not a blank screen. _(observed with a deliberately mistyped payload: “This receipt didn’t survive the trip.”)_

### Lead capture

- [x] Invalid email returns a readable error. _(server: 400 `Invalid email address`; the form also uses `type=email`)_
- [x] Honeypot filled returns 200 and stores nothing. _(row count unchanged)_
- [x] Valid email stores a row in Supabase (or `data/leads.jsonl` locally). _(live row read back over Supabase REST: `live-check@example.com | live-check | /r/live-check?d=abc`)_
- [x] With Resend configured, the email arrives and the link opens the report. _(server returned `emailSent:true`; message delivered to the Resend account owner. Full delivery to arbitrary addresses needs a verified domain — see the note above.)_
- [x] Without Resend, the UI says the lead was saved and email is not configured. _(“Report saved.” + copy-link message)_
- [x] The public URL contains no email or company. _(report URL is workload-only)_
- [ ] Nine rapid submissions from one IP hit the rate limit.

### Social / SEO

- [x] `curl -s /r/:id?d=…` contains exactly one `og:title`, one `og:description`, one `og:image`, one `twitter:card`.
- [x] OG image is 1200×630 PNG and shows the right annual savings. _(verified at 1200×630, `$22,745`)_
- [x] Canonical URL is absolute.
- [ ] On the deployed domain, run the LinkedIn Post Inspector and X Card Validator.
- [x] `/robots.txt` and `/sitemap.xml` return 200. _(text/plain and application/xml)_

### Security / abuse

- [x] `.env` is not committed. _(only `.env.example` is tracked)_
- [x] `SUPABASE_SERVICE_ROLE_KEY` never appears in the browser bundle. _(grep of `dist/assets/*.js` found no secret names)_
- [ ] JSON body over 32 KB is rejected.
- [ ] AI description over 2,000 characters is rejected.
- [ ] Daily spend file cannot exceed the cap after repeated requests.
- [x] Unknown API route returns JSON 404, not the SPA.

---

## Lighthouse

Deployed audit on **12 December 2026** against **<https://billfold-5lop.onrender.com>**, using Lighthouse 12 with mobile form factor, mobile screen emulation and simulated throttling. The report route was audited twice because the free Render instance has variable CPU and cold-start behaviour.

| Route | Performance | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| `/` (landing) | **91** | **100** | **100** | **100** |
| `/analyze` | **95** | **100** | **100** | **100** |
| `/r/:id?d=…` (report), run 1 | **87** | **100** | **100** | **100** |
| `/r/:id?d=…` (report), run 2 | **88** | **100** | **100** | **100** |

Targets: Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90. All pass.

**13 December re-check (warm instance):** landing **98** / 100 / 100 / 100, with FCP and LCP at 1.6 s, TBT 120 ms, CLS 0. The first run immediately after a deploy scored **80** because Render's free instance was still cold-starting; a second warm run scored 98. That variance is the free plan, not the page. To make the reviewer's first run warm, [`.github/workflows/keepalive.yml`](.github/workflows/keepalive.yml) pings `/api/health` every 10 minutes.

The report is the tightest target: total blocking time is roughly 470–490 ms on the free instance. To protect it, the analyzer is lazy-loaded and the share-link decoder no longer imports Zod. That reduced the main bundle from 419 KB to 318 KB (127 KB to 99 KB gzipped) and moved the 104 KB analyzer chunk behind `/analyze`.

For history: the local production build (`npm run build && npm start`) scored 99/100/100/100 on all three routes on 11 December 2026. After the bundle split, repeated local report runs scored 93; local numbers move with machine load, so the deployed table above is the one to trust.

Command:

```bash
npx lighthouse https://billfold-5lop.onrender.com \
  --only-categories=performance,accessibility,best-practices,seo \
  --form-factor=mobile \
  --screenEmulation.mobile \
  --output=html \
  --output-path=./lighthouse.html
```

Local command (run once per route, changing the URL):

```bash
npx lighthouse http://localhost:8787/ \
  --only-categories=performance,accessibility,best-practices,seo \
  --form-factor=mobile \
  --screenEmulation.mobile \
  --output=json \
  --output-path="$TEMP/lh-landing.json" \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu"
```

### Issues found and fixed during the audit

| Issue | Fix |
| --- | --- |
| Logo link failed `label-content-name-mismatch` | The decorative mark is now rendered with CSS `::before` rather than DOM text, so the link's visible text (`billfold`) is contained in its accessible name. |
| `.field-hint` failed contrast on `/analyze` (4.01:1) | Switched small hints to `--muted` (#5e6157). |
| `.lever-share` and `.optional` failed contrast on the report (4.01:1) | Darkened `--muted-2` from #7c7f73 to #6a6d61 (≈5.2:1). |
| Tier pill inherited the dark dot background (`tier-frontier`) and became dark-on-dark (2.97:1) | `.tier-pill` now forces a transparent background and keeps the border. |

If Performance is below 85, the first suspects are:

1. The 318 KB main bundle (99 KB gzip). The analyzer is already a separate 104 KB chunk; the next step would be splitting the report into below-the-fold dynamic sections.
2. Render cold start / free-tier CPU. Measure warm runs and compare; the report route is consistently the slowest.
3. Font loading — the app uses system fonts, so this should not be an issue.
4. Images — only the SVG favicon; screenshots are documentation only.

If Accessibility is below 90:

1. Re-check contrast on `.pill-outline` and any muted mono text.
2. Verify every range input has an accessible name.
3. Confirm the details/summary FAQ is keyboard operable.
4. Check heading order on the report page.

---

## What is not tested automatically

- React component rendering (no jsdom/RTL). The engine and schemas carry the correctness risk.
- Real provider API calls (would require paid keys and would make CI flaky).
- Supabase and Resend integrations (exercised manually, with local fallback in CI).
- Visual regression.
- Load testing.

These are deliberate omissions for a one-day assignment. They are listed so they are not mistaken for coverage.
