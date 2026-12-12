# UNIT ECONOMICS

All figures are **modelled estimates in USD for December 2026**, not observed revenue or invoices. Provider prices are list prices from [`shared/models.js`](shared/models.js). Hosting and email figures are the published entry tiers at the time of writing. Re-check before spending money.

The point of this file is not to show a profitable business. It is to show that the free tool is cheap enough to give away, and to separate the tool's cost from Meterline's committed-capacity economics.

---

## 1. Cost per free report

A report is computed **in the browser**. The only server cost is serving static assets. There is no per-report LLM call in the manual flow and no database write unless the user submits a lead.

| Path | Server work | Marginal cost |
| --- | --- | --- |
| Manual report | Static file + Base64URL decode in browser | effectively $0 |
| Shared report view | Static file + OG HTML injection | effectively $0 |
| OG image render | Satori + Resvg, 1200×630 PNG | see below |
| AI intake | One LLM call + Zod validation | see §2 |
| Lead capture | One DB insert + optional email | see §3 |

At 10,000 manual reports/month, the marginal infrastructure cost is dominated by bandwidth, not compute. A 126 KB gzipped JS bundle is served once and cached; the report payload itself is a URL.

### OG image cost

Satori + Resvg run in-process and typically take tens of milliseconds of CPU per image. There is no third-party screenshot API. Images are cached for one day publicly and one week at the CDN.

| Volume | CPU time | Approx. cost on a $7/mo instance |
| ---: | ---: | --- |
| 1,000 images/mo | ~30 s | < $0.01 |
| 100,000 images/mo | ~50 min | < $0.50 |
| 1,000,000 images/mo | ~8 h | a few dollars, and time to move to a CDN cache |

The CDN cache matters more than the renderer. A social crawler hits each shared link a handful of times; a human viewer hits the HTML, not the PNG.

---

## 2. Cost per AI intake

Defaults:

- Model: `gpt-6-luna` at **$0.10 input / $0.50 output per 1M tokens**
- Max output: 1,200 tokens
- System prompt + catalogue: roughly 1,200–1,400 tokens
- User description cap: 2,000 characters (~500 tokens)
- Timeout: 15 s
- Daily cap: **$1** default, hard-clamped to **$5**

### Per-request estimate

A typical parse:

| Component | Tokens | Price / 1M | Cost |
| --- | ---: | ---: | ---: |
| Input (system + description) | ~2,000 | $0.10 | $0.00020 |
| Output (JSON) | ~600 | $0.50 | $0.00030 |
| **Total** | | | **~$0.0005** |

So one AI parse costs roughly **$0.0005**, or about **half a tenth of a cent**.

### Ceiling per request

The budget reservation uses prompt estimate + **max output tokens**, so the worst case is bounded:

| Component | Tokens | Price / 1M | Cost |
| --- | ---: | ---: | ---: |
| Input (max) | ~2,500 | $0.10 | $0.00025 |
| Output (max) | 1,200 | $0.50 | $0.00060 |
| **Worst case** | | | **~$0.00085** |

At the $1/day default cap, that is roughly **1,100–2,000 AI parses per day** before the cap stops the endpoint. At the hard $5 ceiling, roughly **5,900–10,000**. The per-IP limit (6/hour) is the practical limiter for a single abuser.

### Monthly ceiling

| Cap | Max monthly LLM spend (30 days) |
| ---: | ---: |
| $1/day (default) | **$30** |
| $5/day (hard ceiling) | **$150** |

The brief only requires that a visitor cannot exceed $5/day. The default is deliberately lower: $30/month is an acceptable cost for a free diagnostic, and it limits the damage from a bug or a bot.

### What if the price changes?

The estimate is token-based, so a 2× price change doubles the per-report cost but does not change the architecture. The `LLM_DAILY_CAP_USD` environment variable and the hard clamp are the control, not a forecast.

---

## 3. Cost per lead

Each captured lead incurs:

| Item | Cost |
| --- | ---: |
| Supabase Postgres insert | included in free tier; ~$0 marginal on paid plans |
| Resend transactional email | free tier (3,000/mo at the time of writing); ~$0.0004–$0.001 per email on paid tiers |
| Server CPU | negligible |
| **Marginal total** | **≈ $0.001** |

At 1,000 leads/month, email is roughly **$1** and storage is effectively free. The lead form is not the cost centre.

Assumption: one email per lead. No drip sequence is built. If a sequence is added, multiply by the number of sends.

---

## 4. Hosting

The app is a single Node process plus static files.

| Host | Plan | Monthly | Notes |
| --- | --- | ---: | --- |
| Render | Starter web service | ~$7 | Always-on, 512 MB. The current assignment deployment uses the free tier (spins down after inactivity); Starter is the recommended production plan for a link that must answer immediately. |
| Fly.io | shared-cpu-1x, 256 MB | ~$2–$5 | Requires a Dockerfile or buildpack. |
| Railway | Hobby | ~$5 + usage | Simple Node deploy. |
| Vercel | Serverless functions | $0–$20 | The Express app needs adaptation to a serverless handler. Not the current target. |
| Self-hosted VPS | 1 vCPU / 1 GB | ~$5 | More operational work. |

**Modelled baseline: $7/month** for a single always-on Render instance.

Add-ons:

| Item | Monthly |
| --- | ---: |
| Domain | ~$1 (amortised) |
| Supabase | $0 on free tier for this volume |
| Resend | $0 on free tier for this volume |
| Error/uptime monitoring | $0–$10 |
| **Total baseline** | **~$8–$18/month before LLM spend** |

---

## 5. Total monthly model

| Volume | Hosting | LLM (default $1/day cap) | Email | **Total** |
| --- | ---: | ---: | ---: | ---: |
| 100 reports, 20 AI parses | $7 | < $0.02 | $0 | **~$7** |
| 1,000 reports, 400 AI parses | $7 | ~$0.20 | ~$0.40 | **~$8** |
| 10,000 reports, 4,000 AI parses | $7 | ~$2 | ~$4 | **~$13** |
| Worst case at $1/day | $7 | $30 | — | **~$37** |
| Worst case at $5/day | $7 | $150 | — | **~$157** |

The free tool is viable at small scale because the expensive part (the calculation) happens on the client and the AI is an optional convenience.

---

## 6. Meterline economics

The product shows a **20% committed-capacity discount** as a separate lever, not inside the four cost levers. That is a commercial term, and it only makes sense if Meterline's own cost of serving the capacity is below the discounted price.

This file cannot state Meterline's actual margins; that is internal data not provided in the brief. What can be modelled is the **customer-side** value:

| Customer optimized spend | 20% annual discount | Annual value |
| ---: | ---: | ---: |
| $500/mo | $100/mo | $1,200 |
| $2,000/mo | $400/mo | $4,800 |
| $10,000/mo | $2,000/mo | $24,000 |
| $50,000/mo | $10,000/mo | $120,000 |

The free report's role is to find accounts where this number is material and the workload is stable enough to commit.

### Thresholds used in the GTM plan

| Optimized monthly spend | Action |
| ---: | --- |
| < $500 | No call. Send the report; offer a price alert. |
| $500–$2,000 | Offer a 15-minute review of the levers. |
| > $2,000 and stable | Meterline committed-capacity conversation. |

These are starting hypotheses, not validated conversion data. See [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) for the (currently empty) evidence log.

---

## 7. What would break this model

| Risk | Effect | Mitigation |
| --- | --- | --- |
| AI intake abuse | LLM spend hits the cap daily | Per-IP limit, $1 default, hard $5 clamp, manual fallback |
| AI parse cost rises | Cost per report rises | Token caps; switch model; the manual path is free |
| Render free tier sleeps | Submission link feels broken | Current free deployment can cold-start in ~50 s; upgrade to the $7 Starter plan for always-on |
| Supabase free-tier pause | Leads fail | Local JSONL fallback; report links are stateless |
| OG render spikes | CPU contention | Public CDN cache; consider pre-rendering common cards |
| Report links get very long | Email/Slack truncation | Short-link table in v2 |
| Meterline margin below 20% | The separate lever is not viable | Re-quote; the four-lever report still stands on its own |

---

## 8. Summary

- **Marginal cost of a manual report: ~$0.**
- **Marginal cost of an AI parse: ~$0.0005, bounded at ~$0.00085.**
- **Marginal cost of a lead: ~$0.001.**
- **Fixed cost: ~$7–$18/month, plus up to $30/month at the default LLM cap.**
- **Meterline revenue is not modelled here** because the underlying capacity cost is not in the brief. The customer-side value of the 20% lever is shown instead.

The honest conclusion: this is cheap enough to run as a free wedge at assignment scale. It is not a business model on its own. The business model is the committed-capacity conversion, and that requires real customer conversations that have not happened yet.
