# Billfold

**Your LLM bill has a cheaper twin.**

Billfold is a free LLM cost optimizer built for the Meterline Web Development Intern assignment. You describe a workload in plain English or enter the numbers manually. Billfold finds the cheapest model that still clears the quality bar you choose, then applies caching, batch pricing, smart routing and committed capacity **once each, in a fixed order** — so the savings are defensible rather than stacked.

Live app: **<https://billfold-5lop.onrender.com>** (free Render instance; the first request after idle can take ~50 seconds to wake)
Repository: <https://github.com/RishiDevrana123/billfold>

![Billfold landing page](docs/screenshots/landing.png)

---

## Why it is different

Most LLM cost calculators multiply every discount together and print an impressive number. Billfold does the boring, honest thing:

1. **Downgrade** to the cheapest model that clears your task-specific quality tier.
2. **Cache** the share of input that repeats, using the recommended model's cached-input price.
3. **Batch** only the share of traffic that can wait 24 hours.
4. **Route** only the easy online share, and never for frontier/code/agent workloads.
5. Show **Meterline committed capacity** separately, because it is a commercial commitment, not a free discount.

The four discount levers sum exactly to `current cost − optimised cost`. A test asserts that invariant. There is an honest zero-savings state: if no lower-cost model clears the quality bar, Billfold keeps the current model and says so.

---

## Features

| Requirement | Implementation |
| --- | --- |
| Workload input, 6+ providers, flagship/mid/small models | 21 models across OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq; multiple lines (up to 8); every workload field; `localStorage` persistence |
| Plain-English intake | `POST /api/intake` → structured JSON → Zod validation → review panel with per-field “AI guess” tags; local labelled fallback when no LLM key is configured |
| Deterministic cost engine | `shared/engine.js` — no LLM calls, no randomness, fixed waterfall, quality-tier gating, provider-specific cache/batch rules |
| Results page | Headline annual/monthly numbers, per-line breakdown, top-3 model options, lever chart, Meterline upsell, honest low-savings case |
| Lead capture | Real Express endpoint, Supabase/Postgres in production with local JSONL fallback, transactional email through Resend, honeypot + rate limits + input validation |
| Public report | Stateless shareable URL (`/r/:id?d=…`), server-injected Open Graph/Twitter cards, dynamic 1200×630 PNG through Satori |
| Automated tests | 27 tests in `tests/`; 13 cover the cost engine including the no-double-count invariant; 5 cover LLM output validation |
| CI | `.github/workflows/ci.yml` runs lint, JSDoc type-check, tests and a production build |
| Lighthouse | Deployed mobile audit on 12 Dec 2026: **91** Performance on `/`, **95** on `/analyze`, **87–88** on a real report (two runs), with **100** Accessibility, Best Practices and SEO everywhere. Warm re-check on 13 Dec: **98** on `/`. Details in [TESTS.md](TESTS.md#lighthouse) |

### Screens

| Landing | Analyzer | Report |
| --- | --- | --- |
| ![Landing](docs/screenshots/landing.png) | ![Analyzer](docs/screenshots/analyzer.png) | ![Report](docs/screenshots/report.png) |

### Demo video

A 49-second walkthrough of the deployed app — landing page, sample report, plain-English intake, live parse, review, deterministic report: **[`docs/billfold-demo.mp4`](docs/billfold-demo.mp4)** (790 KB, no audio).

---

## Decisions

Five trade-offs that shaped the build:

1. **Plain JavaScript + JSDoc instead of TypeScript.** The brief allows JavaScript if the reason is stated, and the reviewer can read the code without a build step. `tsc --checkJs` still type-checks the domain layer in CI, so the invariants are checked even though the implementation is `.js`.
2. **One shared domain layer, not a server copy.** The price book, quality tiers, schemas and engine live in `shared/` and are imported by both Vite and Node. This removes a whole class of drift (two copies of a price, two validators) at the cost of a slightly larger client bundle.
3. **Stateless share links instead of stored reports.** Encoding the workload in the URL means no login, no report table and no email or company in the public version. The cost is a long URL and the need for a defensive decoder; the alternative was a privacy and retention burden we did not need.
4. **Zod off the public report path.** The first version validated share links with the same Zod schema and shipped 419 KB of JS, which showed up as 84 Performance on the deployed report. A small dependency-free validator plus a lazy-loaded analyzer brought it to 318 KB and 87–88 Performance. Two validators is a maintenance cost we accepted because the report is the growth loop.
5. **A free-tier LLM and a free-tier database.** The live demo runs the AI intake through Gemini's OpenAI-compatible endpoint on the free tier and stores leads in Supabase's free Postgres, with a JSONL fallback and a manual form when either is missing. This keeps the demo at $0 while still exercising the real code paths; the trade-off is a hard daily cap and, on Render, a ~50 s cold start.

---

## Stack

- **Frontend:** React 19 + React Router 7 + Vite, **plain JavaScript (.js/.jsx)**
- **Backend:** Node.js 20+ and Express 5, **plain JavaScript**
- **Storage:** Supabase Postgres (named as an accepted backend in the brief), with a local JSONL fallback for zero-config development
- **Email:** Resend transactional API
- **OG images:** Satori + `@resvg/resvg-js`, self-hosted Inter fonts
- **Validation:** Zod schemas shared by the form, LLM intake and lead API; a small dependency-free validator decodes share links so the public report does not ship Zod
- **Tests:** Vitest
- **No Next.js. No TypeScript implementation files.** The brief lists React, Vue, Svelte, Solid, vanilla and Next.js as allowed frontends and says TypeScript is “strongly preferred” but permits JavaScript with an explanation. The explanation is in [ARCHITECTURE.md](ARCHITECTURE.md#why-plain-javascript).

---

## Quick start

```bash
npm install
npm run dev
```

- Web: <http://localhost:5173>
- API: <http://localhost:8787>
- Health: <http://localhost:8787/api/health>

The app works with **no keys at all**:

- AI intake falls back to a clearly labelled local keyword parser.
- Leads are stored in `data/leads.jsonl`.
- Email is skipped and the API returns `emailSent: false`.
- The daily LLM budget is irrelevant because no LLM is called.

### Production-style run

```bash
npm run build
npm start
# open http://localhost:8787
```

Express serves the built SPA and all API routes from one process.

---

## Environment

Copy `.env.example` to `.env` and fill only what you need.

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | No | Enables the AI intake. Any OpenAI-compatible provider works. Without it, the labelled fallback is used. |
| `OPENAI_BASE_URL` | No | OpenAI-compatible base URL. Defaults to `https://api.openai.com/v1`; the live demo uses Gemini's free tier at `https://generativelanguage.googleapis.com/v1beta/openai`. |
| `INTAKE_MODEL` | No | Defaults to `gpt-6-luna`; the live demo uses `gemini-3.5-flash` (free tier, $0 per call). |
| `LLM_DAILY_CAP_USD` | No | Defaults to **$1**. Hard-clamped to **$5** in code. |
| `LLM_MAX_OUTPUT_TOKENS` | No | Defaults to 1200. |
| `SUPABASE_URL` | No | Enables Postgres lead storage. |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Server-only Supabase key. Never expose it to the browser. |
| `RESEND_API_KEY` | No | Enables transactional report email. |
| `RESEND_FROM` | No | Verified sender, e.g. `Billfold <reports@yourdomain.com>`. |
| `APP_URL` | Deployed | Canonical origin used in OG tags and email links. |
| `IP_HASH_SALT` | Deployed | Salt for the one-way IP hash stored with leads. |

The server refuses to spend more than the configured daily cap. Even if an operator sets `LLM_DAILY_CAP_USD=100`, the code clamps it to `$5`. The request also has a per-IP hourly limit and a 2,000-character description limit. See [ARCHITECTURE.md](ARCHITECTURE.md#abuse-protection).

### Supabase setup

Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. If either is missing, the server writes `data/leads.jsonl` instead.

---

## Tests and checks

```bash
npm run lint       # ESLint, including React hooks rules
npm run typecheck  # tsc checks the shared JS domain layer via JSDoc
npm test           # 27 Vitest tests
npm run build      # production client build
npm run check      # all of the above except build
```

Test coverage is described in [TESTS.md](TESTS.md). The most important test is:

> `does not double-count: the four levers sum to current − optimised`

---

## Project map

```text
.
├── index.html                 Vite entry, base meta tags
├── shared/                    Code used by both browser and server
│   ├── models.js              Price book: 20 models, 6 providers, source URLs
│   ├── tiers.js               Quality bands, task minimums, overrides
│   ├── engine.js              Deterministic waterfall + routing + options
│   ├── schema.js              Zod schemas for form, LLM output, leads
│   ├── report-schema.js       Dependency-free decoder for share-link lines
│   ├── report.js              Base64URL report codec + share paths
│   ├── presets.js             Sample workloads
│   └── taxonomy.js            Providers, tasks, quality labels
├── server/
│   ├── index.js               Express app, static SPA, OG/health/sitemap
│   ├── routes/intake.js       AI intake endpoint + fallback
│   ├── routes/leads.js        Lead capture + honeypot + limit
│   └── lib/                   Budget, rate limit, storage, email, OG, prompt
├── src/
│   ├── pages/                 Landing, Analyze, Report, NotFound
│   ├── components/            Layout, receipt, line editor, lead form
│   ├── lib/                   API client, hooks, formatting
│   └── styles.css             Cream-paper design system
├── tests/                     engine, schema and fallback-intake tests
├── supabase/schema.sql        Postgres schema
├── scripts/demo.mjs           Terminal demo of the engine
└── docs/screenshots/          README screenshots
```

---

## Pricing

All prices are USD per 1,000,000 tokens, standard tier, short-context rates, checked **11 December 2026**. Sources, cache assumptions, batch rules and promotional caveats are in [PRICING_SOURCES.md](PRICING_SOURCES.md). Quality tiers and every task-specific override are in [MODEL_TIERS.md](MODEL_TIERS.md).

Prices move. The catalogue is one file (`shared/models.js`) and every model carries its source URL so it can be updated without touching the engine.

---

## Deployment

The app is a single Node service. A `render.yaml` is included.

1. Push the repo to GitHub.
2. Create a Render Web Service from the repo.
3. Build command: `npm ci --include=dev && npm run build` (the `--include=dev` is required because `NODE_ENV=production` would otherwise skip Vite)
4. Start command: `npm start`
5. Health check: `/api/health`
6. Set `NODE_ENV=production`, `APP_URL=https://your-service.onrender.com`, `IP_HASH_SALT=<random>`, and optionally the OpenAI/Supabase/Resend keys.
7. If using Supabase, run `supabase/schema.sql` first.
8. Open the deployed URL, run a report, copy the share link, and verify the OG preview in a social-card debugger.

Deployed at **<https://billfold-5lop.onrender.com>** on 12 December 2026. `APP_URL` is set in `render.yaml`, so canonical links and OG tags resolve to the deployed origin. The free instance spins down after inactivity; the first request can take ~50 seconds. Upgrade to `starter` in `render.yaml` to avoid cold starts.

For persistent leads and real email, add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` and `RESEND_FROM` in the Render dashboard. Without them the deployed instance still accepts leads but stores them in an ephemeral JSONL file and returns `emailSent: false`.

---

## Honest limitations

- Prices are list prices. Enterprise discounts, taxes, long-context surcharges, cache-write premiums, retries and evaluation traffic are excluded.
- Quality bands are a judgement call. The matrix and overrides are public; you can disagree and edit `shared/tiers.js`.
- Routing uses a fixed 60/40 easy/hard split. It is a model, not a measurement of your traffic.
- The daily LLM cap is enforced per process. A horizontally scaled deployment would need Redis/Postgres for a shared counter.
- The local JSONL store is for development. Production leads belong in Supabase.
- Report URLs contain the workload, encoded in the `?d=` query parameter. They do not contain email, company or any lead data. Anyone with the link can read the workload.
- No customer interviews are included yet. [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) is a template, not fiction.

---

## Assignment deliverables

| File | What it covers |
| --- | --- |
| [README.md](README.md) | This file |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System design, data flow, why plain JS, failure modes |
| [DEVLOG.md](DEVLOG.md) | Engineering decisions and tradeoffs from the build session |
| [BUILD_LOG.md](BUILD_LOG.md) | Dated build history (see the honesty note before submitting) |
| [RETRO.md](RETRO.md) | What went well, what did not, what comes next |
| [TESTS.md](TESTS.md) | Automated and manual test plan |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price and source URL |
| [MODEL_TIERS.md](MODEL_TIERS.md) | Quality bands, task minimums, overrides |
| [PROMPTS.md](PROMPTS.md) | LLM system prompt, schema and injection defences |
| [GTM.md](GTM.md) | Positioning, ICP, channels, launch plan |
| [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) | Cost per report, email, hosting and Meterline economics |
| [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Real-conversation log template — must be filled by the builder |
| [LANDING_COPY.md](LANDING_COPY.md) | Live copy and alternatives |
| [METRICS.md](METRICS.md) | North star, funnel, event definitions, targets |

---

## License

No license has been declared. This is an assignment submission; add a license before reusing it as a product.
