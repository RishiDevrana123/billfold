# DEVLOG

A chronological log of the engineering work on **11–12 December 2026**. The original build session is 11 December; deployment and the report-bundle optimisation are 12 December. Nothing is backdated; [BUILD_LOG.md](BUILD_LOG.md) explains what still needs real sessions before submission.

---

## 08:00 — Read the brief and chose the shape

The assignment asks for one deployable page, a deterministic cost engine, LLM intake, a results page, lead capture and a public report. The tempting architecture is “LLM returns everything, render it”. That fails the brief: the cost engine has to be deterministic and testable, and a prompt-injected model must not be able to invent a model or a price.

Decision: the LLM is an **input parser only**. It returns a small JSON object that is validated against the same schema as the manual form. It never calculates a cost.

Product name: **Billfold**. The receipt metaphor gives the UI a spine (paper, mono type, perforated edge) and makes the honesty positioning concrete: a bill can be re-priced, but the line items still have to add up.

---

## 09:15 — Stack pivot

Initial plan was Next.js + TypeScript. The user asked for their main stack: **JavaScript + HTML + CSS**, no Next.js. The brief allows React and says TypeScript is “strongly preferred” but permits plain JS with an explanation. It also names Supabase/Postgres as a valid backend, but not MongoDB.

Decision:

- React 19 + Vite, `.jsx`, no TypeScript implementation files.
- Express 5 API in plain `.js`.
- Shared domain modules imported by both browser and server.
- Supabase Postgres for production lead storage; local JSONL fallback.
- Keep `tsc` as a **checker** over the shared JSDoc code, not a compiler. This satisfies the type-check CI step without pretending the project is TypeScript.

Why not Mongo: the brief's accepted backend list names Supabase, Firebase, Cloudflare D1, Neon and Postgres. Postgres is the least surprising choice for a lead table. The app stays MERN-style (React + Node + Express) with a Postgres store.

---

## 10:00 — Price book and quality tiers

Built `shared/models.js` with 20 models across six providers. Every model has:

- standard input/output price
- cached-input price or `null`
- batch input/output and batch-cached-input price or `null`
- Artificial Analysis Intelligence Index or `null`
- source URL and a note about surcharges/promotions

Key modelling decisions:

- **Groq** batch does not stack with prompt caching. `batchCacheRead = batchInput`, and the engine respects it.
- **DeepSeek** has no batch API, so batch levers are zero.
- **Mistral Small 4** has no published cached-input rate on the pricing table; no cache saving is invented.
- **Gemini 3.8 Flash** is on a promotional rate through 2026-12-31. The note says so; the engine uses the current price.

Built `shared/tiers.js` with four bands and task-specific overrides. The first version of the engine recommended a frontier model for “good” chat and produced a 99% saving. That is technically cheaper and practically absurd. Added an Intelligence Index floor: 10-point maximum drop for `frontier`, 15 for `good`, none for `cheapest`. Savings became believable (95% instead of 99%) and the report now has a quality argument, not just a price argument.

---

## 11:00 — Engine and the no-double-count invariant

The engine applies levers in one order:

```text
downgrade → caching → batch → routing → optimized
```

Each lever is calculated on the previous step's output. This is the whole product thesis. If caching is calculated on the original model and batch on the original price, the report double-counts. Wrote `tests/engine.test.js` before trusting the numbers, including:

```js
const leverSum = downgrade + caching + batch + routing;
expect(leverSum).toBeCloseTo(result.savings, 6);
expect(result.currentCost - leverSum).toBeCloseTo(result.optimizedCost, 6);
```

Also tested provider-specific cache rules, zero prefix/batch, no routing for frontier/code/agentic, quality-floor compliance and the already-efficient case.

One bug caught by tests: `cachedUnit` on a model with `cacheRead: null` initially returned `NaN` because `null * number` is `0` in some paths but not all. The fix returns `standardUnit` explicitly when there is no cached rate. Another: `batchPct` was being clamped to `1` instead of `0–1` correctly. Tests now cover the boundaries.

---

## 12:15 — Schema and URL codec

Defined Zod schemas for:

- a form line (strict keys, provider owns model, ranges)
- an LLM intake payload (max 5 lines, `inferred[]`)
- a lead (email, intent enum, honeypot must be empty)
- an intake request (20–2,000 chars)

The URL codec (`shared/report.js`) encodes `{ v, t, lines }` as Base64URL. It validates on decode. Tests assert that encoded data does not contain `email` or `company`, that malformed links throw, and that a link round-trips.

This gives public reports without a database, which matters for the assignment's no-login requirement. The tradeoff is link length and public visibility. Both are documented in the UI and README.

---

## 13:30 — API and abuse protection

Built the Express app in this order:

1. Security headers and 32 KB JSON limit.
2. `/api/health` capability report.
3. `/api/intake` with IP rate limit, budget reserve, timeout and schema validation.
4. `/api/leads` with honeypot, validation, storage and email.
5. `/api/og` with Satori/Resvg.
6. SPA fallback and dynamic OG injection for `/r/:id`.

The daily LLM cap defaults to **$1** and is hard-clamped to **$5** in code, because the brief says a visitor must not be able to run up more than $5/day. The budget is reserved before the call and settled after; concurrent requests are serialised. The per-IP limit is 6 AI parses per hour. The fallback is always the manual form.

Storage is Supabase when configured, otherwise `data/leads.jsonl`. Email is Resend when configured, otherwise the lead is still saved and the API returns `emailSent: false`.

Wrote the Satori OG card with self-hosted Inter. First attempt at font URLs 404'd; downloaded the Inter release zip and copied Regular/Bold into `server/assets/`. Render tested at 1200×630, 38 KB.

---

## 14:30 — UI build

Built the cream-paper design system in one CSS file:

- warm paper background with a faint dot grid
- ink text, acid-green highlighter
- receipt card with perforated bottom and barcode
- mono labels for provenance
- chunky pill buttons
- no component library

Pages:

- **Landing** — hero, live sample receipt, provider strip, four levers, the waterfall, method, intake demo, honest FAQ, final CTA.
- **Analyze** — AI/manual tabs, presets, up to 8 lines, every field, live estimate, AI review with "AI guess" tags.
- **Report** — headline, lever table, per-line model swaps, top-3 options, Meterline upsell, fine print, lead form, print styles.

Accessibility decisions from the start: skip link, semantic landmarks, labelled controls, focus-visible rings, `aria-live` for AI review and copy confirmation, reduced-motion CSS, and a responsive layout down to 360 px.

---

## 15:30 — Verification

Ran:

```bash
npm run lint       # pass
npm run typecheck  # pass (shared + tests, JSDoc/checkJs)
npm test           # 27 pass
npm run build      # pass
```

Started the production server and verified:

- `/api/health` returns capabilities and spend
- `/` returns the SPA with landing meta
- `/api/og` returns a PNG
- `/r/:id?d=…` returns report-specific OG title and description
- a lead POST stores a JSONL row and reports `emailSent: false` without a Resend key

Found and fixed a real bug during this pass: `server/index.js` imported `node:fs/promises` and called `readFileSync`. The report route would have 503'd in production. Replaced with async `readFile`.

Also found duplicate OG tags: `injectMeta` added report tags but did not remove the defaults in `index.html`. Fixed by stripping existing `og:*`, `twitter:*`, canonical and robots tags before injection.

---

## 16:30 — Docs and honesty pass

Wrote all required root documents. Two constraints shaped them:

1. **Customer conversations must be real.** No interviews were conducted in this build session. `CUSTOMER_CONVERSATIONS.md` is a template with a clear “no entries yet” statement. Inventing quotes would be worse than admitting the gap.
2. **The build log must be real.** `BUILD_LOG.md` has fully written entries for 11 and 12 December and placeholders for the remaining sessions. The assignment asks for six dated entries and commits on five distinct days; those cannot be manufactured in two days. The README and BUILD_LOG tell the builder exactly what to fill before submission.

The engineering work is complete and testable. The submission still needs customer conversations and the remaining dated build sessions.

---

## 12 December — deployed and tightened

The app is live at <https://billfold-5lop.onrender.com>. The first Render build failed because `NODE_ENV=production` skipped devDependencies, so the build command now uses `npm ci --include=dev`. Deployed Lighthouse exposed a 614 ms long task on the report route, so I removed Zod from the share-link decoder (`shared/report-schema.js`) and lazy-loaded the analyzer. Main JS dropped from 419 KB to 318 KB and the report now measures 87–88 Performance on the free instance, with 100 Accessibility, Best Practices and SEO.

Still open: Resend is not configured, so the deployed app saves the lead and reports `emailSent: false`. That is a credential gap, not a code path that was skipped.

---

## 12 December — live LLM intake and durable leads, at $0

The deployed app could only ever show the fallback badge because the OpenAI account had no credit. Rather than buy credit, I pointed the existing OpenAI-compatible client at **Gemini's OpenAI-compatible endpoint** (`gemini-3.5-flash`, free tier) and changed only `OPENAI_BASE_URL` and `INTAKE_MODEL`. The prompt, schema, validation, timeout and budget code are untouched, so this is a provider swap rather than a demo-only shortcut.

Supabase: created a project, ran `supabase/schema.sql` (the `leads` table with RLS on and no public policies), and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` on Render. The health endpoint now reports `ai=configured` and `database=supabase`.

One production-only gotcha: Supabase's new `sb_secret_…` keys are rejected when the request has no `User-Agent` ("Forbidden use of secret API key in browser"). Node's `fetch` and curl are fine; a bare PowerShell request is not. Worth remembering before blaming the key.

Also did the submission-compliance pass the brief asked for: rewrote `BUILD_LOG.md` into the exact six-day format, rewrote `RETRO.md` around its five required questions, added a Decisions section and the demo video to the README, and cut GTM / UNIT_ECONOMICS / METRICS back into their word ranges.


---

## Decisions worth revisiting

| Decision | Why | Revisit if |
| --- | --- | --- |
| Stateless Base64URL reports | No login, no database, shareable | Links get shared in contexts with URL length limits |
| 60/40 easy/hard routing split | Simple, explainable | Real traffic data or eval results are available |
| Artificial Analysis as the quality source | Public, comparable | Customer provides their own eval set |
| In-memory rate limits | Single-instance deployment | Scaling horizontally |
| Local JSONL fallback | Zero-config development | Production deployment without Supabase |
| Plain JS + JSDoc type-check | User's requested stack; brief allows it | Team grows and wants compiler-enforced types |

---

## 13 December — email, video, and the honesty pass

Resend was the last stubbed integration. I created an account, generated a server-only key, and set `RESEND_API_KEY` and `RESEND_FROM` on Render. The first live lead came back `201` with `emailSent:true`, and the same row was readable in Supabase — so storage and email are verified together rather than in isolation.

The demo video is a real Playwright capture of the deployed site (49 s, 790 KB H.264), not a slide deck: landing, sample report, a Gemini parse of a plain-English workload, review, then the generated report. Driving the flow end to end found small timing issues that screenshots never showed.

Then the compliance pass: `BUILD_LOG.md` rewritten to the exact six-day format, `RETRO.md` rebuilt around its five required questions, `GTM.md` / `UNIT_ECONOMICS.md` / `METRICS.md` cut back into their word ranges, a Decisions section added to the README, and `CUSTOMER_CONVERSATIONS.md` made to say plainly that zero interviews happened.

One thing I am deliberately not doing: filling the customer conversations with plausible quotes. The brief calls that an instant rejection, and it would also be false. The gap stays visible.
