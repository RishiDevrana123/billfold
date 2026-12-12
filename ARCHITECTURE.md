# Architecture

## Goals

Billfold has to do four things well:

1. Turn a messy workload — typed by a human or parsed by an LLM — into a small, validated set of workload lines.
2. Calculate a defensible monthly cost with a **deterministic** engine that can be tested, audited and re-run.
3. Publish a shareable report with real Open Graph metadata without requiring an account.
4. Capture a lead through a real backend with transactional email and abuse protection.

The product should still work if the LLM key, database and email provider are all unavailable. That constraint drives most of the design.

## Non-goals

- Real-time provider billing or usage API integration.
- Automatic model migration or code changes in the customer's app.
- A login, dashboard, team workspace or long-lived customer database of workloads.
- Predicting quality on the customer's own eval set. Billfold uses published task-tier heuristics and says so.

---

## System shape

```text
                         ┌─────────────────────────────────────────┐
                         │              Browser (React)            │
                         │                                         │
  localStorage ─────────▶│  /            landing                   │
  (workload draft)       │  /analyze     intake + manual form      │
                         │  /r/:id?d=…   public report             │
                         └───────────────┬─────────────────────────┘
                                         │ JSON over same-origin /api
                                         ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                             Express 5 (Node)                             │
│                                                                          │
│  POST /api/intake ──▶ rate limit ──▶ OpenAI JSON-schema call ──▶ Zod      │
│                          │                    │                          │
│                          │                    └─ budget reserve/settle    │
│                          └─ no key ──▶ labelled heuristic fallback       │
│                                                                          │
│  POST /api/leads  ──▶ honeypot ──▶ Zod ──▶ Supabase/JSONL ──▶ Resend     │
│                                                                          │
│  GET  /api/og     ──▶ Satori JSX ──▶ Resvg ──▶ PNG                       │
│  GET  /api/health ──▶ capability report                                  │
│                                                                          │
│  GET  /r/:id      ──▶ read dist/index.html ──▶ inject OG/Twitter tags     │
│  GET  /            ──▶ SPA fallback                                      │
└──────────────────────────────────────────────────────────────────────────┘
                   │                              │
                   ▼                              ▼
        Supabase Postgres (prod)          data/leads.jsonl (local)
        Resend (prod email)               skipped when no key
```

The frontend and server **share the same JavaScript modules** in `shared/`. Vite bundles them for the browser; Node imports them directly. The price book, quality tiers, schemas, URL codec and cost engine cannot drift between client and server.

---

## Why plain JavaScript

The brief explicitly allows React, Vue, Svelte, SolidJS, vanilla JS or Next.js. It says TypeScript is “strongly preferred” and that plain JavaScript needs an explanation. This is the explanation:

- The user's requested stack is JavaScript, not TypeScript.
- The domain layer is pure functions with JSDoc typedefs and a real `tsc` check (`npm run typecheck`). The cost engine, model catalogue and Zod schemas are type-checked on every CI run.
- JavaScript measurably reduced the amount of build tooling: Vite runs JSX directly, and the Express server runs the same files under Node without a compile step. There is no `tsup`, no `ts-node`, no generated `dist/server`.
- The riskiest logic is covered by tests, not by types. The cost engine has explicit tests for the waterfall, provider-specific cache/batch rules, quality gating and the “already efficient” case.
- If this became a larger product, the natural next step is to migrate `shared/` and `server/` to TypeScript first, because that is where the invariants live. The UI can stay JSX.

The `jsconfig.json` remains for editor intelligence. CI runs `tsc -p tsconfig.typecheck.json` over `shared/` and `tests/`. This is a deliberate scope: checking third-party CommonJS packages with `checkJs` produces noise, not signal.

**No TypeScript implementation files ship in this repo.** The CI's type-check is a JSDoc + `checkJs` pass over plain `.js`.

---

## The cost engine

File: `shared/engine.js`

### Inputs

Each workload line contains:

- provider and model id
- requests per month
- average input tokens and output tokens
- task (`chat`, `classification`, `summarisation`, `code`, `rag`, `agentic`)
- quality bar (`frontier`, `good`, `cheapest`)
- repeated-prefix percentage
- batchable percentage

All values are validated against `shared/schema.js` before the engine sees them.

### Model selection

For each line:

1. Look up the current model.
2. Translate the quality bar into a minimum tier for that task (`requiredTier`).
3. Keep models whose task tier is at least the minimum.
4. For `frontier` and `good`, also cap how far the Artificial Analysis Intelligence Index may fall relative to the current model (10 points and 15 points). This prevents a 99% price cut that guts quality. `cheapest` opts out because the user has said price wins after the task floor.
5. Among eligible models that cost no more than the current model at list price, choose the cheapest.

If nothing qualifies, the current model is recommended and `qualityMismatch` may be set. There is no invented upgrade.

### Waterfall

The lever order is fixed:

```text
current list cost
  ├─ 1. downgrade  = current − recommended list cost
  ├─ 2. caching    = recommended list − recommended cached
  ├─ 3. batch      = cached − blended(cached, batch)
  ├─ 4. routing    = blended − routed
  └─ optimized
```

Each step is calculated on the output of the previous step. The four deltas therefore sum exactly to `current − optimized`. The engine also clamps each lever to `>= 0`, so a provider with no cache/batch discount cannot create negative savings.

### Provider-specific rules

- **Caching** uses `cacheRead` only if the provider publishes one. A model with `cacheRead: null` gets no cache saving.
- **Batch** applies only to the `batchPct` share. `batchCacheRead` encodes whether batch and caching stack:
  - OpenAI, Anthropic, Google, Mistral: discounted cached input under batch.
  - Groq: batch and cache do **not** stack, so `batchCacheRead === batchInput`.
  - DeepSeek: no batch API, so batch saving is zero.
- **Routing** is available for chat, classification, summarisation and RAG, only when:
  - quality is not `frontier`,
  - not all traffic is batchable,
  - the user's quality bar is above the absolute floor.
  It sends 60% of the online share to the cheapest model one tier below the bar. Code and agentic work are never routed.
- **Meterline** is not part of the waterfall. It is `optimizedCost × 20%`, displayed separately because it requires a committed-capacity purchase. The headline “total annual upside” adds the four levers and Meterline but labels the components.

### Top-three options

The report shows up to three models per line: the current model, the recommended model, and the cheapest remaining eligible models. Each option shows standard list cost **before** caching or batch, so the numbers are comparable and do not pretend that every option would use the same operational levers.

---

## Quality tiers

File: `shared/tiers.js`

Four bands:

| Band | Label | Meaning |
| --- | --- | --- |
| 4 | Frontier | Closest to the quality ceiling |
| 3 | Strong | Good enough for most production work |
| 2 | Capable | Fine for narrow, checked jobs |
| 1 | Budget | Simple, high-volume work with cheap errors |

Base bands come from the Artificial Analysis Intelligence Index (checked 2026-12-11):

- `>= 50` → 4
- `30–49` → 3
- `15–29` → 2
- `< 15` → 1

Task-specific overrides correct known weaknesses. The full matrix and rationale are in [MODEL_TIERS.md](MODEL_TIERS.md).

---

## AI intake

File: `server/lib/llm.js`

The model receives a strict system prompt and a JSON Schema (`response_format: json_schema`, `strict: true`). It does **not** calculate costs or recommend models.

Pipeline:

1. `POST /api/intake` validates the request body with Zod (20–2,000 characters, strict keys).
2. Rate limiter: 6 requests per IP per hour.
3. Budget reserve: estimate prompt + max output tokens, check against the daily cap before calling the provider.
4. Call the OpenAI-compatible endpoint with a 15-second timeout.
5. Parse JSON, strip fences if present.
6. Validate with `parseIntake` — the **same** provider/model/task/quality/range rules as the manual form.
7. If invalid, return a 422 with a human-readable message and `fallback: "manual"`. Nothing is applied.
8. If valid, return a **draft** to the review panel. The user must click “Looks right — edit the numbers” before it replaces the form.
9. Every field the model guessed is listed in `inferred[]`; the UI renders an “AI guess” tag. Editing a field removes its tag.

No LLM key? The endpoint returns a labelled `mode: "heuristic"` draft from `server/lib/heuristic-intake.js`. It is a keyword parser, not AI. The UI says “Local fallback draft”. The user still reviews it.

No network? The client shows an error, a code, and a direct link to the manual form. The manual form never depends on the LLM.

Full prompt and schema: [PROMPTS.md](PROMPTS.md).

---

## Stateless public reports

A report URL looks like:

```text
/r/8f3a1c9b2e4d?d=eyJ2IjoxLCJ0IjoiMjAyNi0xMi0xMVQwODowMzo1MC41NjVaIiwibGluZXMiOlt7...
```

`d` is Base64URL-encoded JSON:

```json
{ "v": 1, "t": "2026-12-11T08:03:50.565Z", "lines": [ …validated workload lines… ] }
```

Properties:

- No login, no server-side report row, no expiry.
- The payload is validated on every decode. A corrupt or oversized link renders a friendly “receipt didn’t survive the trip” page, not a crash.
- The share-link decoder (`shared/report-schema.js`) is dependency-free so Zod stays in the analyzer/API bundle instead of the public report bundle.
- The payload contains only workload inputs. It never contains email, company, role or spend band.
- The report page computes the cost in the browser with the same engine as the preview.
- The server decodes the same `d` on `/r/:id` to inject OG/Twitter tags. A crawler therefore sees the actual savings headline and a dynamic OG image.
- Report links are public by design. Anyone with the link can read the workload. The UI says this.

The encoded length is capped at 12,000 characters; the workload itself is capped at 8 lines.

### OG image

`GET /api/og?current=…&optimized=…&savings=…&lines=…`

- Satori renders a 1200×630 layout with the Billfold mark, annual savings, current/optimised monthly costs and line count.
- Inter Regular/Bold are self-hosted in `server/assets/` to avoid a network dependency at render time.
- Resvg converts SVG to PNG.
- Response is cached for one day publicly, one week at the CDN.

---

## Lead capture and email

File: `server/routes/leads.js`

1. Honeypot check (`website` field). Bots get a 200 with no storage.
2. Zod validation: email, optional company/role/spend band, intent enum, report id/path, savings numbers.
3. Per-IP rate limit: 8 leads per hour.
4. Storage:
   - If Supabase is configured, `POST /rest/v1/leads` with the service-role key.
   - Otherwise append one JSON line to `data/leads.jsonl`.
   - The IP is salted and hashed (SHA-256, 32 chars). Raw IP is not stored.
5. Email:
   - If Resend is configured, send a transactional report email with the share link and an optional Meterline call note.
   - If not, the lead is still stored; the API returns `emailSent: false` and the UI tells the user to copy the link.
6. No lead list endpoint exists. The public report never reads the database.

Supabase schema: [`supabase/schema.sql`](../supabase/schema.sql). RLS is enabled with no public policies; only the service role can read/write.

---

## Abuse protection

The brief requires that a visitor cannot run up more than **$5/day** on the LLM key.

Layers:

| Layer | Limit |
| --- | --- |
| Per-IP AI intake | 6 requests / hour (fixed window) |
| Request body | 32 KB JSON limit |
| Description length | 2,000 characters |
| Output tokens | 1,200 max |
| Timeout | 15 seconds |
| Daily budget | Default $1, hard-clamped to $5 in `server/config.js` |
| Budget check | Reserve before the call, settle to actual after; persisted to `data/llm-spend.json` |
| Honeypot | Lead form `website` field |
| Lead rate | 8 / hour / IP |
| Origin | Same-origin only; no CORS opened |

`server/lib/budget.js` serialises reservations through a promise chain so two concurrent requests cannot both pass the same remaining budget. The estimate is based on prompt characters / 4 plus max output tokens at the intake model's rates. If the estimate would exceed the cap, the request is rejected with a 429 and a manual-form fallback.

The cap is per process and the local counter file is best-effort on ephemeral filesystems. For a horizontally scaled deployment, replace the in-memory limiter and spend counter with Redis or a Postgres row. The hard clamp to $5 is still enforced per instance; the deployment in `render.yaml` is a single instance.

---

## Frontend

- **Landing** — static, receipt-led design, live sample computed from the same engine, FAQ, method explanation.
- **Analyze** — tabs for AI intake and manual entry; presets; up to 8 lines; every field; localStorage persistence; AI review; live estimate sidebar.
- **Report** — decodes the URL, shows headline numbers, lever waterfall, per-line model swap, top-three options, Meterline upsell, honest low-savings case, lead form, print styles.
- **Design system** — warm cream paper, ink, acid green, mono labels, system/dark UI. No UI library, no icon library, no animation library. This keeps the bundle small and Lighthouse-friendly.

Accessibility choices: skip link, landmarks, labelled inputs, visible focus rings, `aria-live` for review/toast, semantic headings, color contrast, reduced-motion support, no color-only state.

---

## Failure modes

| Failure | Behaviour |
| --- | --- |
| LLM key missing | Labelled local heuristic draft; manual form works |
| LLM timeout / 5xx / invalid JSON | 422/504 with a code, error copy, and “Use manual form” |
| LLM schema violation | 422; nothing applied |
| Budget exhausted | 429; manual form recommended |
| Supabase down | 503; report link still works; user can copy it |
| Resend down | Lead stored; `emailSent: false` |
| Malformed report URL | Friendly missing-report page |
| OG render failure | 500 text response; page still loads |
| No `dist` build in production | 503 with a build instruction, not a stack trace |
| localStorage full/private mode | Try/catch; form still works for the session |

---

## Deployment

Single Render Web Service (or any Node host):

```text
build: npm ci && npm run build
start: npm start
health: /api/health
```

`render.yaml` is included. Static assets are served with a one-year immutable cache; `index.html` is served with `no-cache`. API responses are not cached except `/api/og`.

### Scaling notes

- Move rate limiting and budget accounting to Redis/Postgres.
- Move the report codec to a short-link table if URLs become too long.
- Add a queue for email so a slow Resend call does not delay the lead response.
- Add a real provider-pricing sync job; the catalogue is deliberately manual and auditable for this assignment.
